import EventBus from 'js-event-bus';
import { Cleanup } from 'mvvm-lib';

/** An event payload class; its static `eventName` is the bus channel. */
export interface EventType<T> {
  readonly eventName: string;
  new (...args: never[]): T;
}

export function publish<T extends object>(eventBus: EventBus, event: T): void {
  const { eventName } = event.constructor as EventType<T>;
  // js-event-bus binds the second argument as `this`; listeners receive the arguments after it.
  eventBus.emit(eventName, null, event);
}

export function subscribe<T>(eventBus: EventBus, type: EventType<T>, handler: (event: T) => void): Cleanup {
  const callback = (event: T) => handler(event);
  eventBus.on(type.eventName, callback);
  return () => {
    eventBus.detach(type.eventName, callback);
  };
}
