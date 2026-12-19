import { asset, Lang, Project, sourceUrl } from '../lib/data';
import Icon from './Icon';

type Props = { project: Project; lang: Lang; brief?: boolean };

export function MacDownload({ project, lang, brief = false }: Props) {
  const { macApp, title, id } = project;
  if (!macApp) return null;
  const label = lang === 'ru' ? 'Скачать для Mac' : 'Download for Mac';
  return (
    <a
      className={brief ? 'mac-download' : 'mac-download btn primary'}
      href={asset('/mac/' + macApp.file)}
      download={macApp.file}
      aria-label={label + ' — ' + title[lang] + ' (DMG)'}
      aria-describedby={(brief ? 'requirements-' : 'install-') + id}
    >
      <Icon name="download" size={brief ? 17 : 19} />
      {label}
    </a>
  );
}

export function MacInstructions({ project, lang }: Props) {
  if (!project.macApp) return null;
  const ru = lang === 'ru';
  return (
    <div id={'install-' + project.id} className="mac-instructions">
      <h3>macOS 14+ · Apple Silicon / Intel · v{project.macApp.version}</h3>
      <p>
        {ru
          ? 'Откройте DMG, перетащите приложение в «Программы» и запустите его оттуда.'
          : 'Open the DMG, drag the app to Applications and open it from there.'}
      </p>
      <p>
        {ru
          ? 'У сборки нет подписи Developer ID и заверения Apple. macOS может заблокировать первый запуск. '
          : 'This build has no Developer ID signature or Apple notarization. macOS may block the first launch. '}
        <a
          href={'https://support.apple.com/' + (ru ? 'ru-ru' : 'en-us') + '/102445'}
          rel="noreferrer"
        >
          {ru ? 'Рекомендации Apple' : 'Apple’s guidance'}
        </a>
      </p>
    </div>
  );
}

export default function ProjectFiles({ project, lang, brief = false }: Props) {
  const { id, title, webSource, macApp } = project;
  if (!webSource) return null;
  const ru = lang === 'ru';
  const web = project.groups.includes('mac')
    ? ru
      ? 'Веб-демо'
      : 'Web demo'
    : ru
      ? 'Веб-версия'
      : 'Web app';

  function links(native: boolean) {
    const version = native ? 'Swift · macOS' : web;
    const source = native ? 'tree/main/projects/' + id : webSource;
    const name = title[lang] + ' · ' + version;
    const code = (ru ? 'Код на GitHub' : 'Source on GitHub') + ' — ' + name;
    const download = (ru ? 'Скачать ZIP' : 'Download ZIP') + ' — ' + name;
    const file = id + (native ? '-macos' : '') + '.zip';
    return (
      <div className="file-links">
        {!brief && <strong>{version}</strong>}
        <a
          className="source-link"
          href={sourceUrl + '/' + source}
          rel="noreferrer"
          title={code}
          aria-label={code}
        >
          <Icon name="github" size={18} />
          {!brief && 'GitHub'}
        </a>
        {native && brief ? (
          <MacDownload project={project} lang={lang} brief />
        ) : (
          <a
            className="zip-link"
            href={asset('/downloads/' + file)}
            download={file}
            title={download}
            aria-label={download}
          >
            <Icon name="download" size={17} />
            {brief ? 'ZIP' : ru ? 'Скачать ZIP' : 'Download ZIP'}
          </a>
        )}
      </div>
    );
  }

  if (brief) return links(Boolean(macApp));
  return (
    <div className="project-files">
      {macApp && links(true)}
      {links(false)}
      <p>
        {ru
          ? 'Распакуйте веб-версию и откройте index.html в браузере.'
          : 'Unzip the web version and open index.html in your browser.'}
        {macApp && (
          <>
            {' '}
            <a href={asset('/mac/SHA256SUMS.txt')}>
              {ru ? 'Контрольные суммы DMG' : 'DMG checksums'}
            </a>
          </>
        )}
      </p>
    </div>
  );
}
