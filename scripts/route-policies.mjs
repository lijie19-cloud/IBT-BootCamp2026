import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';

const roles = ['anonymous','customer','staff','courier','restaurant'];
const rows = [];
function visit(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) { visit(file); continue; }
    if (!file.endsWith('.controller.ts')) continue;
    const source = ts.createSourceFile(file, fs.readFileSync(file,'utf8'), ts.ScriptTarget.Latest, true);
    const decorators = node => ts.canHaveDecorators(node) ? (ts.getDecorators(node) ?? []).map(d => {
      const expr = d.expression;
      if (!ts.isCallExpression(expr)) return { name: expr.getText(source), args: [] };
      return { name: expr.expression.getText(source), args: expr.arguments.map(a => ts.isStringLiteral(a) ? a.text : a.getText(source)) };
    }) : [];
    for (const cls of source.statements.filter(ts.isClassDeclaration)) {
      const cd = decorators(cls);
      const controller = cd.find(d => d.name === 'Controller');
      if (!controller) continue;
      for (const method of cls.members.filter(ts.isMethodDeclaration)) {
        const md = decorators(method);
        const route = md.find(d => ['Get','Post','Patch','Delete','Put','Options'].includes(d.name));
        if (!route) continue;
        const all = [...cd,...md];
        const isPublic = all.some(d => d.name === 'Public');
        const allowed = (md.find(d=>d.name==='Roles') ?? cd.find(d=>d.name==='Roles'))?.args;
        const policy = all.find(d=>d.name==='CheckPolicy')?.args[0];
        const upload = all.some(d=>d.name==='SetMetadata' && d.args[0]?.includes('IMAGE_UPLOAD_RESOURCE'));
        const dish = cls.name?.text === 'DishesController' && method.name.getText(source) === 'update';
        const rule = [policy ? 'OrderPolicy '+policy : '', upload ? 'ImageUploadPolicyGuard: same restaurant' : '', dish ? 'DishPolicy: same restaurant' : ''].filter(Boolean).join('; ');
        const routePath = ['/api/v1',controller.args[0] ?? '',route.args[0] ?? ''].join('/').replace(/\/+/g,'/').replace(/\/$/,'');
        const cells = roles.map(role => isPublic ? 'Public' : role === 'anonymous' ? '401' : allowed && !allowed.includes(role) ? '403' : rule ? 'Policy' : 'Allow');
        rows.push([route.name.toUpperCase()+' '+routePath,...cells,rule || (isPublic?'Public route':'Authenticated; no additional route policy')]);
      }
    }
  }
}
visit('src');
rows.sort((a,b)=>a[0].localeCompare(b[0]));
const text = '# HTTP authorization policies\n\nGenerated from controller decorators by `node scripts/route-policies.mjs`. Global JWT authentication applies unless Public is declared. Role checks run before resource policies. Allow means the authorization layer permits the request, subject to validation and business rules. Policy requires the resource checks in the last column. Staff bypasses OrderPolicy ownership checks, while transitions still apply.\n\n| Route | Anonymous | Customer | Staff | Courier | Restaurant | Resource policy |\n|---|---|---|---|---|---|---|\n' + rows.map(r=>'| '+r.join(' | ')+' |').join('\n')+'\n\nWebSocket /orders authenticates the handshake. Restaurant rooms are joined using the verified restaurant ID. watchOrder checks OrderPolicy read before joining.\n';
fs.writeFileSync('docs/route-policies.md',text);
console.log('Documented',rows.length,'routes');
