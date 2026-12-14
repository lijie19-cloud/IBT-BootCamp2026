# Live Orders WebSocket matrix

Connect to the `/orders` Socket.IO namespace. Put the access token in `handshake.auth.token`. A successful `watchOrder` acknowledgement is `{ "watching": <id> }`; rejected watches report the generic `Order not found` exception.

| #   | Scenario                                           | Expected behavior                                                             |
| --- | -------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | Connect with a current access token                | Join `user:{id}`; set `socket.data.user`; log connection                      |
| 2   | Connect without a token                            | Server disconnects the socket                                                 |
| 3   | Connect with expired, invalid, or stale-role token | Server disconnects the socket                                                 |
| 4   | Restaurant account connects                        | Join both `user:{id}` and `restaurant:{id}`                                   |
| 5   | Customer watches their own order                   | Join `order:{id}` and acknowledge the order ID                                |
| 6   | Customer watches another user's order              | No room join; generic `Order not found`                                       |
| 7   | Customer watches a missing order                   | Same generic `Order not found` response as scenario 6                         |
| 8   | Authorized PATCH changes an order status           | Emit `order.status-changed`; sockets in its order room receive the new status |

Reconnects authenticate again and rejoin the user and restaurant rooms. The browser client reissues its watch request after reconnect, then can refetch the order over HTTP using the account's access token.
