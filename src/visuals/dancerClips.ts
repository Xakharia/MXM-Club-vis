import { DancerClip } from '../types/visualizer';
import { videoStorageService } from '../services/videoStorageService';

export const BUILT_IN_DANCER_CLIPS: DancerClip[] = [
  {
    id: 'builtin-dancer-ballroom',
    name: 'Ballroom Dancer',
    url: '/assets/aistudio/lv_7661556563982798088_20261111192939_a4bb0fe6.mp4',
    type: 'video',
    enabled: true,
    isUser: false,
  },
  {
    id: 'builtin-dancer-back-tattoo',
    name: 'Back Tattoo Dancer',
    url: '/assets/aistudio/VID_20260926_042720_465_7e561984.mp4',
    type: 'video',
    enabled: true,
    isUser: false,
  },
  {
    id: 'builtin-dancer-neon-line',
    name: 'Neon Line Dancer',
    url: '/assets/aistudio/exploring_the_space_between_analog_and_digital._i_create_layered_visual_worlds_shaped_through_distortion__texture__and_color._if_you_re_a_band__musician__or__cd33b1a2.mp4',
    type: 'video',
    enabled: true,
    isUser: false,
  },
  {
    id: 'builtin-dancer-royal-club',
    name: 'Royal Club Dancer',
    url: '/videos/vidu-video-3548358834105689_a76a305a.mp4',
    type: 'video',
    enabled: true,
    isUser: false,
  },
];

export const DANCER_STORAGE_KEY = 'club_viz_user_clips_meta_v2';

/**
 * Load all clips: User clips from IndexedDB (with fresh ObjectURLs) + Built-in clips
 */
export async function loadAllDancerClips(): Promise<DancerClip[]> {
  try {
    const userRecords = await videoStorageService.loadAllVideos();
    const userClips: DancerClip[] = userRecords
      .filter(rec => !rec.name.toLowerCase().trim().endsWith('(mp4 loop)'))
      .map(rec => ({
        id: rec.id,
        name: rec.name,
        url: rec.url,
        type: rec.type,
        enabled: true,
        isUser: true,
      }));

    return [...userClips, ...BUILT_IN_DANCER_CLIPS];
  } catch (err) {
    console.warn('Failed to load user videos from IndexedDB', err);
    return [...BUILT_IN_DANCER_CLIPS];
  }
}

/**
 * Save user uploaded video file into IndexedDB
 */
export async function saveUserVideoClip(file: File): Promise<DancerClip> {
  const id = `user-clip-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
  const isGif = file.type.includes('gif') || file.name.toLowerCase().endsWith('.gif');
  const name = file.name.replace(/\.[^/.]+$/, "");

  const url = await videoStorageService.saveVideo(id, name, file);

  return {
    id,
    name,
    url,
    type: isGif ? 'gif' : 'video',
    enabled: true,
    isUser: true,
    fileSize: file.size,
  };
}

/**
 * Remove a user clip by ID
 */
export async function removeUserVideoClip(id: string): Promise<void> {
  await videoStorageService.deleteVideo(id);
}
