import type { ComputedRef, Ref } from "vue";

import type {
  NavigationItem,
  PageLink,
} from "#layers/bbf/app/types/navigation";

import {
  computed,
  defineTabs,
  onBeforeUnmount,
  onMounted,
  useAppConfig,
  useNuxtApp,
  useRoute,
  useRouter,
} from "#imports";
import { isWithin, parentPath } from "#layers/bbf/app/utils/navigation";

/**
 * The header as the app configures it, in the reader's words: the way
 * home, the line under the church's name, and each link, the one whose
 * page is being read marked.
 */
export const useNavigation = (): {
  home: string;
  tagline: ComputedRef<string>;
  links: ComputedRef<NavigationItem[]>;
} => {
  const { header } = useAppConfig();
  const { $t } = useNuxtApp();
  const route = useRoute();

  const home = "/";

  const tagline = computed(() => $t(header.tagline));

  const links = computed(() =>
    header.links.map((link) => ({
      label: $t(link.label),
      to: link.to,
      active: isWithin(route.path, link.to),
    })),
  );

  return { home, tagline, links };
};

/**
 * Publishes the header's height to the root as `--header-height`, so what
 * sticks under it, or scrolls to a heading, can leave it room.
 */
export const useHeaderHeight = (
  element: Readonly<Ref<HTMLElement | null>>,
): void => {
  let observer: ResizeObserver | null = null;

  const publish = () => {
    if (!element.value) return;
    document.documentElement.style.setProperty(
      "--header-height",
      `${element.value.offsetHeight}px`,
    );
  };

  onMounted(() => {
    publish();
    if (!element.value) return;
    observer = new ResizeObserver(publish);
    observer.observe(element.value);
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = null;
    document.documentElement.style.removeProperty("--header-height");
  });
};

/**
 * The way back from a page: up to the page it is under, or, when a page of
 * the site brought the reader here, the step back to that one.
 */
export const usePageBack = () => {
  const router = useRouter();
  const route = useRoute();

  const up = computed(() => parentPath(route.path));

  const leave = () => {
    if (router.options.history.state.back) {
      router.back();
    } else {
      router.push(up.value);
    }
  };

  return { up, leave };
};

/**
 * The tabs of a page's header: each a link to one page of the record, the
 * one being read marked, or a page under it. Nothing given, nothing shown.
 */
export const usePageTabs = (pages: () => PageLink[] | undefined) => {
  const route = useRoute();

  const active = computed(
    () => pages()?.find((page) => isWithin(route.path, page.to))?.to,
  );

  return defineTabs(() => ({
    tabs: (pages() ?? []).map((page) => ({
      value: page.to,
      label: page.label,
      icon: page.icon,
      link: { to: page.to },
    })),
    modelValue: active.value,
  }));
};
