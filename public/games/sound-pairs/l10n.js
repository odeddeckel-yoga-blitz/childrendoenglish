/* Sound Pairs — interface strings (see ../cde-l10n.js). The spoken and shown
   English words stay English; only the chrome and the meaning line switch. */
var IC=window.CDE_IC||function(){return '';};
window.CDE_STRINGS={
  en:{sub:'Two words that sound <b>almost</b> the same. Listen, then tap the word you heard!',start:IC("play")+' Start listening',
      level:'Level',of:'of',again:'Hear it again',right:IC("check")+' Right!',youHeard:'You heard:',notWord:'not',listenBoth:IC("volume-2")+' Hear both',next:'Next '+IC("arrow-right"),
      levelDone:'Level done!',nextLevel:'Next level '+IC("arrow-right"),retry:IC("rotate-ccw")+' Try this level again',allDone:IC("trophy")+' Super ears!',hardest:'Trickiest sound for you:',
      allRight:'You got every sound!',playAgain:IC("rotate-ccw")+' Play again',moreGames:IC("gamepad-2")+' More games',tip:'Tip: tap the loudspeaker to hear it again, as often as you like.',
      teachTitle:'Two sounds. Listen!',meetTitle:'Two words. Listen!',which:'What did you hear?',notYet:'Almost! Listen once more.',endTry:'Good try! These sounds are tricky.'},
  he:{sub:'שתי מילים שנשמעות <b>כמעט</b> אותו דבר. מקשיבים ומקישים על המילה ששמעתם!',start:IC("play")+' מתחילים להקשיב',
      level:'שלב',of:'מתוך',again:'לשמוע שוב',right:IC("check")+' נכון!',youHeard:'שמעתם:',notWord:'ולא',listenBoth:IC("volume-2")+' לשמוע את שתיהן',next:'הבא '+IC("arrow-left"),
      levelDone:'השלב הושלם!',nextLevel:'לשלב הבא '+IC("arrow-left"),retry:IC("rotate-ccw")+' לנסות את השלב שוב',allDone:IC("trophy")+' אוזניים של אלופים!',hardest:'הצליל הכי מבלבל בשבילכם:',
      allRight:'הבחנתם בכל הצלילים!',playAgain:IC("rotate-ccw")+' לשחק שוב',moreGames:IC("gamepad-2")+' עוד משחקים',tip:'טיפ: לוחצים על הרמקול ושומעים שוב, כמה שרוצים.',
      teachTitle:'שני צלילים. הקשיבו!',meetTitle:'שתי מילים. הקשיבו!',which:'מה שמעתם?',notYet:'כמעט! מקשיבים עוד פעם.',endTry:'ניסיון יפה! הצלילים האלה מבלבלים.'},
  es:{sub:'Dos palabras que suenan <b>casi</b> igual. ¡Escucha y toca la palabra que oíste!',start:IC("play")+' Empezar a escuchar',
      level:'Nivel',of:'de',again:'Escuchar otra vez',right:IC("check")+' ¡Bien!',youHeard:'Oíste:',notWord:'no',listenBoth:IC("volume-2")+' Escuchar las dos',next:'Siguiente '+IC("arrow-right"),
      levelDone:'¡Nivel completado!',nextLevel:'Siguiente nivel '+IC("arrow-right"),retry:IC("rotate-ccw")+' Repetir este nivel',allDone:IC("trophy")+' ¡Súper oídos!',hardest:'El sonido más difícil para ti:',
      allRight:'¡Acertaste todos los sonidos!',playAgain:IC("rotate-ccw")+' Jugar otra vez',moreGames:IC("gamepad-2")+' Más juegos',tip:'Consejo: toca el altavoz para escuchar otra vez, cuantas veces quieras.',
      teachTitle:'Dos sonidos. ¡Escucha!',meetTitle:'Dos palabras. ¡Escucha!',which:'¿Qué oíste?',notYet:'¡Casi! Escucha otra vez.',endTry:'¡Buen intento! Estos sonidos son difíciles.'}
};
/* he + es are MACHINE DRAFT, not read by a speaker: teachTitle (12-14), and meetTitle, which, notYet, endTry (01-02; "which" is the
   line of the game's card on the home page). */
