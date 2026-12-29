import { NAV, NAV_WORDS } from '../data/siteNav';
import LanguagePicker from './LanguagePicker';
import Pic from './Pic';

/** The header of the home page on the app's first screens: the logo leads home, then the site's menu. Not counted (data-c-ignore);
 *  div with a role, not <nav>: the counted names of what follows are numbered by the <nav>s before them (component-clicks.js).
 *  children: buttons that stand before the language button in the page and in the second row on the screen (the menu). */
export default function AppHeader({ lang = 'en', onSelectLanguage, className = '', children, after }) {
  const l = NAV[lang] ? lang : 'en';
  return (
    <div className={`hh${className ? ` ${className}` : ''}`}>
      <a className="logo" href={NAV[l].home} data-c-ignore=""><Pic of="talk" className="" /><span lang="en" dir="ltr">Children Do English</span></a>
      <div className="site-head" role="navigation" aria-label={NAV_WORDS[l].navLabel} data-c-ignore="">
        {NAV[l].links.map(([href, key]) => <a key={key} href={href}>{NAV_WORDS[l][key]}</a>)}
      </div>
      {children}
      {onSelectLanguage && <span className="pick" data-m1="lang"><LanguagePicker lang={lang} onSelectLanguage={onSelectLanguage} /></span>}
      {after}
    </div>
  );
}
