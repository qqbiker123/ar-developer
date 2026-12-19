import { asset, Lang, Project, sourceUrl } from '../lib/data';
import Icon from './Icon';

type Props = { project: Project; lang: Lang; brief?: boolean };

export default function ProjectFiles({ project, lang, brief = false }: Props) {
  const { id, title, webSource, macSource } = project;
  if (!webSource) return null;
  const ru = lang === 'ru';
  const web = project.groups.includes('mac')
    ? ru ? 'Веб-демо' : 'Web demo'
    : ru ? 'Веб-версия' : 'Web app';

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
        <a
          className="zip-link"
          href={asset('/downloads/' + file)}
          download={file}
          title={download}
          aria-label={download}
        >
          <Icon name="download" size={17} />
          {brief ? (native ? 'Swift' : 'ZIP') : ru ? 'Скачать ZIP' : 'Download ZIP'}
        </a>
      </div>
    );
  }

  if (brief) return links(Boolean(macSource));
  return (
    <div className="project-files">
      {macSource && links(true)}
      {links(false)}
      <p>
        {ru
          ? 'Распакуйте веб-версию и откройте index.html в браузере.'
          : 'Unzip the web version and open index.html in your browser.'}
        {macSource && (ru
          ? ' Для сборки приложения на Mac следуйте инструкции в README.md.'
          : ' To build the Mac app from source, follow README.md.')}
      </p>
    </div>
  );
}
