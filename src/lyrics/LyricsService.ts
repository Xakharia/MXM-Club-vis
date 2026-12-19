import { LyricLine, TrackMetadata, LyricSourceType, LyricSourceStatus } from '../types/visualizer';
import { BUILT_IN_TRACKS } from '../audio/clubTracks';

export class LyricsService {
  private static onlineCache: Map<string, LyricLine[]> = new Map();

  /**
   * Parse LRC text format into structured LyricLine array
   */
  public static parseLRC(lrcText: string): LyricLine[] {
    const lines = lrcText.split('\n');
    const result: LyricLine[] = [];
    const timeRegex = /\[(\d{2}):(\d{2})(?:\.(\d{2,3}))?\]/g;

    for (const line of lines) {
      // Reset regex index for safety
      timeRegex.lastIndex = 0;
      const match = timeRegex.exec(line);
      if (match) {
        const minutes = parseInt(match[1], 10);
        const seconds = parseInt(match[2], 10);
        const msStr = match[3] || '0';
        const ms = msStr.length === 2 ? parseInt(msStr, 10) * 10 : parseInt(msStr, 10);
        const time = minutes * 60 + seconds + ms / 1000;
        const text = line.replace(/\[\d{2}:\d{2}(?:\.\d{2,3})?\]/g, '').trim();
        if (text) {
          result.push({ time, text });
        }
      }
    }

    return result.sort((a, b) => a.time - b.time);
  }

  /**
   * Get lyrics embedded directly in the track metadata or built-in track list
   */
  public static getEmbeddedLyrics(track: TrackMetadata): LyricLine[] {
    if (track.lyrics && track.lyrics.length > 0) {
      return track.lyrics;
    }

    const builtIn = BUILT_IN_TRACKS.find(
      t => t.id === track.id || (t.title.toLowerCase() === track.title.toLowerCase())
    );
    if (builtIn && builtIn.lyrics && builtIn.lyrics.length > 0) {
      return builtIn.lyrics;
    }

    return [];
  }

  /**
   * Fetch synced lyrics from LRCLIB community database
   */
  public static async fetchOnlineLyrics(track: TrackMetadata): Promise<LyricLine[]> {
    if (track.sourceType === 'mic') {
      return [];
    }

    const cacheKey = `${track.title.toLowerCase()}___${track.artist.toLowerCase()}`;
    if (LyricsService.onlineCache.has(cacheKey)) {
      return LyricsService.onlineCache.get(cacheKey)!;
    }

    try {
      const params = new URLSearchParams({
        track_name: track.title,
        artist_name: track.artist === 'Local Audio' ? '' : (track.artist || ''),
      });
      if (track.duration && track.duration > 0) {
        params.append('duration', Math.round(track.duration).toString());
      }

      const response = await fetch(`https://lrclib.net/api/get?${params.toString()}`);
      if (response.ok) {
        const data = await response.json();
        if (data.syncedLyrics) {
          const parsed = LyricsService.parseLRC(data.syncedLyrics);
          if (parsed.length > 0) {
            LyricsService.onlineCache.set(cacheKey, parsed);
            return parsed;
          }
        } else if (data.plainLyrics) {
          const plainLines = data.plainLyrics.split('\n').filter((l: string) => l.trim().length > 0);
          const interval = track.duration > 0 ? track.duration / (plainLines.length + 1) : 4;
          const parsed = plainLines.map((txt: string, idx: number) => ({
            time: idx * interval,
            text: txt.trim()
          }));
          if (parsed.length > 0) {
            LyricsService.onlineCache.set(cacheKey, parsed);
            return parsed;
          }
        }
      }
    } catch {
      // Offline or network error
    }

    return [];
  }

  /**
   * Check availability of all 3 lyric sources for the current track
   */
  public static async checkSourcesAvailability(
    track: TrackMetadata,
    customLrcLyrics: LyricLine[] = [],
    customLrcFileName?: string
  ): Promise<LyricSourceStatus[]> {
    const embedded = LyricsService.getEmbeddedLyrics(track);
    const hasCustom = customLrcLyrics.length > 0;
    
    // Check online lyrics (cached or query)
    const online = await LyricsService.fetchOnlineLyrics(track);

    return [
      {
        type: 'online',
        label: 'Online Synced Lyrics (LRCLIB)',
        available: online.length > 0,
        count: online.length,
        description: online.length > 0 
          ? `Found ${online.length} synced lines via online search`
          : 'No online lyrics found for this title/artist',
      },
      {
        type: 'embedded',
        label: 'Embedded in Music File',
        available: embedded.length > 0,
        count: embedded.length,
        description: embedded.length > 0 
          ? `Found ${embedded.length} embedded timing lines in track metadata`
          : 'No embedded lyric metadata in this file',
      },
      {
        type: 'lrc_file',
        label: 'Custom .LRC File',
        available: hasCustom,
        count: customLrcLyrics.length,
        fileName: customLrcFileName,
        description: hasCustom 
          ? `Loaded "${customLrcFileName || 'lyrics.lrc'}" with ${customLrcLyrics.length} timed lines`
          : 'Upload your own synchronized .lrc file',
      },
    ];
  }

  /**
   * Resolve active lyrics based on user choice
   */
  public static async getLyricsByChoice(
    track: TrackMetadata,
    sourceChoice: LyricSourceType,
    customLrcLyrics: LyricLine[] = []
  ): Promise<LyricLine[]> {
    const sanitize = (lines: LyricLine[]) => 
      lines.filter(l => !l.text.toLowerCase().includes('heavy 4/4 kick drums building'));

    if (sourceChoice === 'lrc_file') {
      if (customLrcLyrics.length > 0) return sanitize(customLrcLyrics);
    } else if (sourceChoice === 'embedded') {
      const embedded = LyricsService.getEmbeddedLyrics(track);
      if (embedded.length > 0) return sanitize(embedded);
    } else if (sourceChoice === 'online') {
      const online = await LyricsService.fetchOnlineLyrics(track);
      if (online.length > 0) return sanitize(online);
    }

    // Smart fallback if preferred source is empty:
    // 1. Embedded
    const embedded = LyricsService.getEmbeddedLyrics(track);
    if (embedded.length > 0) return sanitize(embedded);

    // 2. Custom LRC
    if (customLrcLyrics.length > 0) return sanitize(customLrcLyrics);

    // 3. Online
    const fallbackOnline = await LyricsService.fetchOnlineLyrics(track);
    return sanitize(fallbackOnline);
  }

  /**
   * Backward-compatible getLyrics helper
   */
  public static async getLyrics(track: TrackMetadata): Promise<LyricLine[]> {
    return LyricsService.getLyricsByChoice(track, 'online');
  }

  /**
   * Find the active lyric line for current playback time
   */
  public static getCurrentLine(lyrics: LyricLine[], currentTime: number): { current: LyricLine | null; index: number } {
    if (!lyrics || lyrics.length === 0) return { current: null, index: -1 };

    let foundIdx = -1;
    for (let i = 0; i < lyrics.length; i++) {
      if (currentTime >= lyrics[i].time) {
        foundIdx = i;
      } else {
        break;
      }
    }

    if (foundIdx >= 0) {
      // Active for up to 6.5 seconds or until next lyric
      const nextTime = foundIdx + 1 < lyrics.length ? lyrics[foundIdx + 1].time : lyrics[foundIdx].time + 6.5;
      if (currentTime <= nextTime) {
        return { current: lyrics[foundIdx], index: foundIdx };
      }
    }

    return { current: null, index: -1 };
  }
}
