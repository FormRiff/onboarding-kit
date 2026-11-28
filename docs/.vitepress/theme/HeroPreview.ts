import { defineComponent, h, onBeforeUnmount, onMounted, ref } from 'vue';
import { createOnboarding, memoryStorage } from '@formriff/onboarding';
import type { Onboarding } from '@formriff/onboarding';

const tourId = 'hero-workspace';

export default defineComponent({
  name: 'HeroPreview',
  setup() {
    const create = ref<HTMLElement | null>(null);
    const progress = ref<HTMLElement | null>(null);
    const help = ref<HTMLElement | null>(null);
    const ready = ref(false);
    const played = ref(false);
    let kit: Onboarding | undefined;

    onMounted(() => {
      kit = createOnboarding({
        storage: memoryStorage(),
        tours: [
          {
            id: tourId,
            steps: [
              {
                id: 'create',
                target: () => create.value,
                title: 'Create a project',
                content: 'Start your next idea here.',
                placement: 'bottom-end',
              },
              {
                id: 'progress',
                target: () => progress.value,
                title: 'Track your progress',
                content: 'See which projects are still in progress.',
                placement: 'bottom-start',
              },
              {
                id: 'help',
                target: () => help.value,
                title: 'Find help anytime',
                content: 'Open the help center from your workspace.',
                placement: 'bottom-end',
              },
            ],
          },
        ],
      });
      kit.mount();
      ready.value = true;
    });

    onBeforeUnmount(() => kit?.destroy());

    return () =>
      h('section', { class: 'hero-preview', 'aria-label': 'Interactive workspace tour' }, [
        h('div', { class: 'hero-workspace-bar' }, [
          h('span', { class: 'hero-workspace-mark', 'aria-hidden': 'true' }, 'W'),
          h('strong', 'Workspace'),
          h('span', { class: 'hero-workspace-help', ref: help }, 'Help center'),
        ]),
        h('div', { class: 'hero-workspace-content' }, [
          h('div', { class: 'hero-workspace-heading' }, [
            h('h2', 'Projects'),
            h('span', { class: 'hero-workspace-create', ref: create }, '+ New project'),
          ]),
          h('ul', { class: 'hero-workspace-projects' }, [
            h('li', [h('strong', 'Website refresh'), h('span', 'In progress')]),
            h('li', [h('strong', 'Customer research'), h('span', 'Complete')]),
          ]),
          h('span', { class: 'hero-workspace-progress', ref: progress }, '1 project in progress'),
        ]),
        h('footer', { class: 'hero-preview-footer' }, [
          h('span', 'Explore the workspace in three steps.'),
          h(
            'button',
            {
              type: 'button',
              disabled: !ready.value,
              onClick: () => {
                played.value = true;
                void kit?.start(tourId, { resume: false });
              },
            },
            played.value ? 'Replay tour' : 'Start tour',
          ),
        ]),
      ]);
  },
});
