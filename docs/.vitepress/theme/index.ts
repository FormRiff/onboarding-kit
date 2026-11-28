import DefaultTheme from 'vitepress/theme';
import { useData, type DefaultTheme as ThemeConfig, type Theme } from 'vitepress';
import { defineComponent, h } from 'vue';
import FrameworkLinks from './FrameworkLinks';
import InstallCommand from './InstallCommand';
import ReactTour from './ReactTour';
import HeroPreview from './HeroPreview';
import LiveTour from './LiveTour';
import '@formriff/onboarding/styles.css';
import './style.css';
import './hero.css';

const DocSection = defineComponent({
  setup() {
    const { page, theme } = useData<ThemeConfig.Config>();

    return () => {
      const sidebar = theme.value.sidebar;
      if (!Array.isArray(sidebar)) return null;

      const path = `/${page.value.relativePath}`.replace(/(?:index)?\.md$/, '');
      const section = sidebar.find((group) => group.items?.some((item) => item.link === path));

      return section?.text ? h('p', { class: 'docs-section' }, section.text) : null;
    };
  },
});

export default {
  extends: DefaultTheme,
  Layout() {
    return h(DefaultTheme.Layout, null, {
      'home-hero-actions-after': () => h(InstallCommand),
      'home-hero-image': () => h(HeroPreview),
      'doc-before': () => h(DocSection),
    });
  },
  enhanceApp({ app }) {
    app.component('FrameworkLinks', FrameworkLinks);
    app.component('LiveTour', LiveTour);
    app.component('ReactTour', ReactTour);
  },
} satisfies Theme;
