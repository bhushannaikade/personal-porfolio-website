document.documentElement.classList.add('js');

const menuButton = document.querySelector('.nav-toggle');
const navigation = document.querySelector('#primary-navigation');

function setMenuOpen(isOpen) {
  menuButton.setAttribute('aria-expanded', String(isOpen));
  navigation.classList.toggle('is-open', isOpen);
}

menuButton.addEventListener('click', () => {
  const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
  setMenuOpen(!isOpen);
});

navigation.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenuOpen(false));
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenuOpen(false);
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 680) setMenuOpen(false);
});

const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

const projectsContainer = document.querySelector('#github-project-grid');
const projectsStatus = document.querySelector('#projects-status');

function createExternalLink(label, href) {
  const link = document.createElement('a');
  link.href = href;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.textContent = label;
  return link;
}

function safeWebUrl(value) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : null;
  } catch {
    return null;
  }
}

function createRepositoryCard(repository, index) {
  const card = document.createElement('article');
  card.className = 'github-project-card';

  const top = document.createElement('div');
  top.className = 'repo-card-top';
  const number = document.createElement('span');
  number.className = 'repo-number';
  number.textContent = `REPOSITORY ${String(index + 1).padStart(2, '0')}`;
  top.append(number);
  if (repository.fork) {
    const fork = document.createElement('span');
    fork.className = 'repo-fork';
    fork.textContent = 'FORK';
    top.append(fork);
  }

  const title = document.createElement('h3');
  title.className = 'repo-title';
  const repoUrl = safeWebUrl(repository.html_url);
  const titleLink = document.createElement('a');
  titleLink.textContent = repository.name;
  if (repoUrl) {
    titleLink.href = repoUrl;
    titleLink.target = '_blank';
    titleLink.rel = 'noopener noreferrer';
  }
  title.append(titleLink);

  const description = document.createElement('p');
  description.className = 'repo-description';
  description.textContent = repository.description || 'No description added yet.';

  const topics = document.createElement('div');
  topics.className = 'repo-topics';
  (repository.topics || []).slice(0, 4).forEach((topic) => {
    const tag = document.createElement('span');
    tag.textContent = topic;
    topics.append(tag);
  });

  const bottom = document.createElement('div');
  bottom.className = 'repo-card-bottom';
  const language = document.createElement('span');
  language.className = 'repo-language';
  language.textContent = repository.language || 'Open source';
  const stats = document.createElement('div');
  stats.className = 'repo-stats';
  const stars = document.createElement('span');
  stars.textContent = `★ ${Number(repository.stargazers_count || 0).toLocaleString()}`;
  const forks = document.createElement('span');
  forks.textContent = `⑂ ${Number(repository.forks_count || 0).toLocaleString()}`;
  stats.append(stars, forks);
  bottom.append(language, stats);

  const actions = document.createElement('div');
  actions.className = 'repo-actions';
  const homepageUrl = safeWebUrl(repository.homepage);
  if (homepageUrl) actions.append(createExternalLink('Live demo ↗', homepageUrl));
  if (repoUrl) actions.append(createExternalLink('View on GitHub ↗', repoUrl));

  card.append(top, title, description, topics, bottom, actions);
  return card;
}

async function loadGitHubProjects() {
  if (!projectsContainer || !projectsStatus) return;

  try {
    const repositories = [];
    let page = 1;
    let hasMore = true;

    while (hasMore) {
      const url = `https://api.github.com/users/bhushannaikade/repos?type=owner&sort=updated&per_page=100&page=${page}`;
      const response = await fetch(url, { headers: { Accept: 'application/vnd.github+json' } });
      if (!response.ok) throw new Error(`GitHub returned ${response.status}`);

      const batch = await response.json();
      if (!Array.isArray(batch)) throw new Error('Unexpected GitHub response');
      repositories.push(...batch);
      hasMore = batch.length === 100;
      page += 1;
    }

    repositories.sort((a, b) => Date.parse(b.pushed_at || b.updated_at) - Date.parse(a.pushed_at || a.updated_at));

    if (repositories.length === 0) {
      projectsStatus.textContent = 'No public repositories were found.';
      return;
    }

    repositories.forEach((repository, index) => {
      projectsContainer.append(createRepositoryCard(repository, index));
    });
    projectsStatus.textContent = `${repositories.length} public repositories · sorted by recent activity`;
  } catch (error) {
    projectsStatus.classList.add('is-error');
    projectsStatus.textContent = 'Could not load repositories right now. ';
    projectsStatus.append(createExternalLink('Browse all repositories on GitHub ↗', 'https://github.com/bhushannaikade?tab=repositories'));
  }
}

loadGitHubProjects();
