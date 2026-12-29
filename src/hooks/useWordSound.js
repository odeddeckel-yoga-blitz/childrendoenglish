import { useCallback, useLayoutEffect, useRef } from 'react';
import { speakWord, stopWordAudio, whenWordAudioDone } from '../utils/sound';

/** The spoken word belongs to what is on the screen. When `key` (the question, the card) changes, or the screen goes away, the
 *  word stops at once and a replay that has not begun is dropped: a clip that had not ended (slow connection, a device whose
 *  sound output hangs) went on over the next question until that one's own word came. A layout effect, so it is quiet before the next picture is painted.
 *  sayLater(word, ms): a replay for this question only. goOn(ms, next): after ms, and after the word has ended, next(). */
export default function useWordSound(key) {
  const say = useRef(null), go = useRef(null), turn = useRef(0);
  useLayoutEffect(() => () => {
    turn.current++;
    clearTimeout(say.current); clearTimeout(go.current);
    stopWordAudio();
  }, [key]);
  const sayLater = useCallback((text, ms) => {
    clearTimeout(say.current);
    say.current = setTimeout(() => speakWord(text), ms);
  }, []);
  const goOn = useCallback((ms, next) => {
    const mine = ++turn.current;
    clearTimeout(go.current);
    go.current = setTimeout(() => whenWordAudioDone(1800, () => { if (mine === turn.current) next(); }), ms);
  }, []);
  return { sayLater, goOn };
}
