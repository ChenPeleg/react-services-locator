---
name: react-services-locator
description: Write and use services in a React 18 app with the `react-services-locator` package (`AbstractBaseService`, `ServicesProvider`, `useService`). Use when a project imports `react-services-locator` or holds a copy of its source, when adding a service, making one service use another, mocking a service in a component test, or fixing errors such as "[ServicesResolver] Service X does not exist".
license: GPL-3.0
---

# react-services-locator

A small service locator for React: services are classes, one provider at the root creates them, and components get them with a hook.

## Set up

First check how the project has it: as an npm dependency, or as a copy of the `src` files (the README recommends copying). With a copy, import from the local path.

```shell
npm install react-services-locator
```

**React 18 only.** The published 1.0.1 build crashes on import with React 19. On React 19, copy the files in [`src`](https://github.com/ChenPeleg/react-services-locator/tree/main/src) into the project instead of installing.

## Write a service

Extend `AbstractBaseService` and pass the resolver to `super`:

```typescript
import { AbstractBaseService, ServicesResolver } from 'react-services-locator';

export class DataService extends AbstractBaseService {
    constructor(resolver: ServicesResolver) {
        super(resolver);
    }

    async getData(url: string): Promise<string> {
        const response = await fetch(url);
        return response.text();
    }
}
```

## Use one service from another

Call `this.servicesResolver.getService(...)` inside a method:

```typescript
export class ProfileService extends AbstractBaseService {
    constructor(resolver: ServicesResolver) {
        super(resolver);
    }

    getProfile() {
        return this.servicesResolver.getService(DataService).getData('/profile');
    }
}
```

- The property is `servicesResolver`. Some README examples say `servicesProvider`, which is `undefined`.
- Do not call `getService` in a constructor. Services are created in list order, so it fails for any service listed later.

## Register the services

Wrap the app once, and keep the list **outside the component**:

```tsx
import { ServicesProvider } from 'react-services-locator';

const services = [
    DataService,
    ProfileService,
    // needs constructor arguments: use a factory
    {
        provide: HttpService,
        useFactory: (resolver: ServicesResolver) => new HttpService(resolver, 'https://api.example.com'),
    },
];

export const App = () => (
    <ServicesProvider services={services}>
        <Main />
    </ServicesProvider>
);
```

An inline `services={[...]}` is a new array on every render, so each time the component holding it re-renders, every service is created again and loses its state.

The component is `ServicesProvider`; `ServiceLocatorProvider`, which appears in the README, is not exported. Use one provider for the whole app: a nested one hides the services of the outer one.

## Use it in components

```tsx
import { useService } from 'react-services-locator';

const dataService = useService(DataService);
const [data, profile] = useService([DataService, ProfileService]);
```

`useService` is a hook, so the rules of hooks apply. Services are not reactive: changing a field on one does not re-render anything. Keep what the UI shows in React state.

## Mock a service in tests

Register the mock under the real class with `useClass`. Components stay unchanged:

```tsx
class MockDataService extends DataService {
    async getData() {
        return 'mocked';
    }
}

const services = [{ provide: DataService, useClass: MockDataService }, ProfileService];

render(<ServicesProvider services={services}><Profile /></ServicesProvider>);
```

In Vitest, the npm package fails with `Failed to resolve entry for package "react-services-locator"`, because its `package.json` has only a `module` field. Add this to the Vitest config:

```typescript
resolve: { mainFields: ['module', 'main'] }
```

## Errors

| Message | Cause |
| --- | --- |
| `[ServicesResolver] Service X does not exist` | `X` is not in the list, is registered under another `provide` value, is hidden by a nested provider, or was requested in a constructor before it was created |
| `getService is not a function` | The component is not inside a `ServicesProvider` |
| `Cannot read properties of undefined (reading 'ReactCurrentDispatcher')` or `'ReactCurrentOwner'` | React 19 with the npm package; copy the source instead |

The package logs a stray `true` to the console for each service listed as a plain class. It is harmless.
