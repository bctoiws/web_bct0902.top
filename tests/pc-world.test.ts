import { describe, expect, it } from 'vitest';
import { STORY_BEATS, sampleStoryCamera } from '../src/lib/pc-world/room-story';
import { t } from '../src/i18n/utils';

describe('3D room story beats & i18n coverage', () => {
  it('defines 4 story beats with bilingual translations and portrait reveal progression', () => {
    expect(STORY_BEATS).toHaveLength(4);
    for (const beat of STORY_BEATS) {
      for (const field of ['chip', 'title', 'subtitle', 'cta', 'href'] as const) {
        const key = `pc_world.story.beats.${beat.id}.${field}`;
        expect(t('vi', key)).not.toBe(key);
        expect(t('en', key)).not.toBe(key);
      }
    }
    expect(sampleStoryCamera(0, false).portraitReveal).toBe(0);
    expect(sampleStoryCamera(2 / 3, false).portraitReveal).toBe(1);
    expect(sampleStoryCamera(1 / 3, true).activeBeatIndex).toBe(1);
    expect(sampleStoryCamera(1, false).activeBeatIndex).toBe(3);
  });
});
