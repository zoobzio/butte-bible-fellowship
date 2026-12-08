import { reactive, ref } from "vue";
import { vi } from "vitest";
import {
  useAsyncData,
  useNuxtApp as useLayerNuxtApp,
} from "@bbf/nuxt/testing/imports";

export * from "@bbf/nuxt/testing/imports";

export { defineTabs } from "@zoobzio/vue/definitions/tabs";
export { accessBrowser } from "@zoobzio/nuxt/stores/browser";
export { createBrowser } from "@zoobzio/nuxt/factories/browser";
export { createExplorer } from "@zoobzio/nuxt/factories/explorer";
export { createPages } from "@zoobzio/nuxt/factories/pages";
export { createCalendar } from "@zoobzio/nuxt/factories/calendar";
export { createEditor } from "@zoobzio/nuxt/factories/editor";
export { createForm } from "@zoobzio/nuxt/factories/form";
export { createTable } from "@zoobzio/nuxt/factories/table";
export { createTimeline } from "@zoobzio/nuxt/factories/timeline";
export { createViews } from "@zoobzio/nuxt/factories/views";

const logger = {
  level: ref("info"),
  backlog: ref([]),
  trace: () => {},
  debug: () => {},
  info: () => {},
  warn: () => {},
  error: () => {},
};

export const callHook = vi.fn(async () => {});

export const addHooks = vi.fn(() => () => {});

export const useNuxtApp = () => ({
  ...useLayerNuxtApp(),
  $log: logger,
  $logger: () => logger,
  callHook,
  hooks: { addHooks },
});

export const clearNuxtApp = () => {
  callHook.mockClear();
  addHooks.mockClear();
};

const auth = reactive({
  current: null as { sub: string; name?: string; email?: string } | null,
  logout: vi.fn(async () => {
    auth.current = null;
  }),
});

export const setAuthUser = (user: typeof auth.current) => {
  auth.current = user;
};

export const clearAuth = () => {
  auth.current = null;
  auth.logout.mockClear();
};

export const useAuth = () => auth;

export const useRuntimeConfig = () => ({ public: {} });

const router = {
  back: vi.fn(),
  push: vi.fn(async () => {}),
  replace: vi.fn(async () => {}),
};

export const clearRouter = () => {
  router.back.mockClear();
  router.push.mockClear();
  router.replace.mockClear();
  navigateTo.mockClear();
};

export const useRouter = () => router;

type RouteGuard = () => unknown;

// What a page asks before it is left: kept as it is registered, for a test
// to ask in the router's place.
const guards = { leave: [] as RouteGuard[] };

export const routeGuards = () => guards;

export const clearRouteGuards = () => {
  guards.leave = [];
};

export const onBeforeRouteLeave = (guard: RouteGuard) => {
  guards.leave.push(guard);
};

export const navigateTo = vi.fn(async () => {});

export { usePress } from "@bbf/nuxt/testing/press";

export const useLazyAsyncData = <T>(
  _key: string,
  handler: () => Promise<T>,
) => {
  const data = ref<T | null>(null);
  const error = ref<unknown>(null);
  const status = ref<"pending" | "success" | "error">("pending");
  const pending = ref(true);
  handler()
    .then(
      (value) => {
        data.value = value;
        status.value = "success";
      },
      (caught: unknown) => {
        error.value = caught;
        status.value = "error";
      },
    )
    .finally(() => {
      pending.value = false;
    });
  return { data, error, status, pending };
};

export const useRequest = useAsyncData;

export const useLazyRequest = useLazyAsyncData;

const indicator = {
  start: vi.fn(),
  finish: vi.fn(),
};

// Whether a Nuxt instance is reachable: in setup, on the client, within a
// request on the server. Off, a client of the API is made without the
// indicator.
let instance = true;

export const setNuxtInstance = (reachable: boolean) => {
  instance = reachable;
};

export const tryUseNuxtApp = () => (instance ? useNuxtApp() : null);

export const clearLoadingIndicator = () => {
  indicator.start.mockClear();
  indicator.finish.mockClear();
  instance = true;
};

export const useLoadingIndicator = () => indicator;
