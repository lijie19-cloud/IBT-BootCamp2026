# Module graph

This graph follows the Nest module `imports` arrays. Arrows point from a module to a module it imports.

```mermaid
flowchart TD
  App[AppModule] --> Config[AppConfigModule]
  App --> Logger[LoggerModule]
  App --> Auth[AuthModule]
  App --> Restaurants[RestaurantsModule]
  App --> Dishes[DishesModule]
  App --> Orders[OrdersModule]
  App --> Uploads[UploadsModule]
  App --> Support[SupportModule]
  App --> Maintenance[MaintenanceModule]
  App --> Redis[RedisConnectionModule]
  App --> Events[EventEmitterModule]
  App --> Queues[BullModule]
  App --> Schedules[ScheduleModule]
  App --> Throttle[ThrottlerModule]
  Dishes --> Restaurants
  Orders --> Restaurants
  Orders --> Dishes
  Orders --> Notifications[NotificationsModule]
  Orders --> Auth
  Notifications --> Auth
  Notifications --> Restaurants
  Notifications --> Mail[MailModule]
  Support --> AI[AiModule]
  Maintenance --> Uploads
```

`AppModule` owns cross-cutting request handling. Domain modules depend downward on exported repositories and services; no domain module imports `AppModule`.

This is an editable reference, not the required photo of a hand-drawn graph. Draw the same arrows on paper, photograph it, and save the image beside this file before submission.
