/* CV en ligne — Osée Eboua Epane */
(function () {
  'use strict';
  document.documentElement.classList.add('js');

  /* ---------------------------------------------------------------------
     Projets : pour en ajouter un, copiez un bloc et déposez les images
     dans assets/img/projects/<id>/ (1.webp, 2.webp, …).
     --------------------------------------------------------------------- */
  var PROJECTS = [
    {
      id: 'nc-engineering', title: 'NC Engineering', type: 'site', typeLabel: 'Site web',
      year: '2022', client: 'Cédric Nguelemo', images: 2,
      summary: "Site vitrine d'une entreprise de génie civil : construction de maisons et fourniture d'eau.",
      desc: "NC Engineering conçoit et réalise des maisons d'habitation et fournit de l'eau. J'ai réalisé le site vitrine, l'identité visuelle et les supports de marketing digital.",
      services: 'Site vitrine, branding, marketing digital',
      url: 'https://www.nc-engeniering.com'
    },
    {
      id: 'scalom-house-plans', title: 'Scalom House Plans', type: 'app', typeLabel: 'Application web',
      year: '2021', client: 'Scalom Corporate', images: 4,
      summary: "Plateforme de vente en ligne de plans d'architecture, avec paiement et back-office.",
      desc: "Plateforme de vente de plans architecturaux développée de zéro : catalogue filtrable, comptes premium et paiement en ligne côté visiteur (Vue.js), back-office d'administration côté entreprise (Laravel).",
      services: 'Analyse, conception, développement, déploiement',
      period: 'Avril – octobre 2021',
      stack: ['Laravel', 'Vue.js', 'PostgreSQL', 'JWT', 'Docker'],
      url: 'https://www.scalomhouseplans.com'
    },
    {
      id: 'testreport', title: 'TestReport', type: 'app', typeLabel: 'Application web',
      year: '2021', client: 'Projet de Bachelor (Allemagne)', images: 1,
      summary: 'Visualisation de résultats de tests à partir de fichiers .VTR.',
      desc: "Application réalisée pour accompagner un étudiant allemand dans son Bachelor : elle importe des fichiers de résultats de tests au format .VTR et les présente sous forme de tableaux de bord lisibles.",
      services: 'Conception et développement',
      period: 'Septembre 2021 · 4 semaines',
      url: 'https://github.com/oseeeb/testreport', linkLabel: 'Voir le code sur GitHub ↗'
    },
    {
      id: 'scalom-corporate', title: 'Scalom Corporate', type: 'site', typeLabel: 'Site web',
      year: '2021', client: 'Scalom Corporate', images: 4,
      summary: 'Site corporate bilingue pour une société de services numériques en génie civil.',
      desc: "Site corporate de Scalom Corporate, société d'ingénierie qui propose des services numériques dans le génie civil : présentation des services, offres d'emploi et contact.",
      services: 'Site vitrine',
      period: 'Mars 2021 · 2 semaines',
      url: 'https://www.scalomcorporate.com'
    },
    {
      id: 'batiboo', title: 'Batiboo SARL', type: 'site', typeLabel: 'Site web',
      year: '2021', client: 'Batiboo SARL', images: 4,
      summary: "Site vitrine d'un bureau d'études spécialisé dans les plans d'architecture.",
      desc: "Batiboo est un bureau d'études en génie civil spécialisé dans les plans d'architecture. Le site présente ses services et ses réalisations, et s'adapte au mobile.",
      services: 'Site vitrine responsive',
      period: 'Octobre 2021 · 2 semaines',
      url: 'https://www.batiboo.scalomcorporate.com'
    },
    {
      id: 'mboket', title: 'MBOKET', type: 'brand', typeLabel: 'Logo',
      year: '2021', client: 'Hassan Mboket', images: 5, contain: true, cover: 5,
      summary: "Logo d'une entreprise de développement et de matériel informatique.",
      desc: "Création du logo d'une jeune entreprise de développement informatique et de fourniture d'équipement. Plusieurs pistes proposées en 48 heures, la dernière a été retenue.",
      services: 'Identité visuelle',
      period: 'Novembre 2021 · 48 h'
    },
    {
      id: 'edenin', title: 'Edenin', type: 'app', typeLabel: 'Application web',
      year: '2020 – 2021', client: 'Christian Kemabia', images: 1,
      summary: 'Librairie en ligne de livres illustrés et audio africains.',
      desc: "Plateforme de vente en ligne de livres illustrés et de livres audio africains, réalisée avec l'équipe de développeurs de DareCorp.",
      services: 'Développement en équipe',
      url: 'https://edenin.co'
    },
    {
      id: 'starmarket', title: 'StarMarket', type: 'site', typeLabel: 'E-commerce & marketing',
      year: '2020', client: 'Starstel SARL', images: 6, cover: 4,
      summary: "Boutique en ligne d'électronique, avec ses campagnes et son identité visuelle.",
      desc: "Boutique en ligne de téléphones, téléviseurs et matériel informatique. J'ai développé et administré le site, et conçu les visuels des campagnes et du merchandising.",
      services: 'Site e-commerce, marketing digital, branding',
      url: 'https://www.starstel.cm'
    },
    {
      id: 'starstel', title: 'Starstel SARL', type: 'site', typeLabel: 'Site web',
      year: '2017 – 2020', client: 'Starstel SARL', images: 2,
      summary: "Site d'une entreprise d'installation et de maintenance de sites télécom.",
      desc: "Starstel installe et maintient des sites de téléphonie mobile et vend du matériel informatique. J'ai réalisé son site web en parallèle de missions réseaux et télécoms sur le terrain.",
      services: 'Site web, réseaux et télécoms',
      url: 'https://www.starstel.cm'
    }
  ];

  var IMG = function (p, n) { return 'assets/img/projects/' + p.id + '/' + n + '.webp'; };

  /* Rendu des cartes ---------------------------------------------------- */
  var list = document.getElementById('projects');
  if (list) {
    list.innerHTML = PROJECTS.map(function (p, i) {
      return (
        '<li class="project reveal" data-type="' + p.type + '">' +
          '<button type="button" class="project__btn" data-index="' + i + '" aria-haspopup="dialog">' +
            '<span class="project__media' + (p.contain ? ' project__media--contain' : '') + '">' +
              '<img src="' + IMG(p, p.cover || 1) + '" alt="" loading="lazy" decoding="async">' +
            '</span>' +
            '<span class="project__info">' +
              '<span class="project__top"><span>' + p.typeLabel + '</span><span>' + p.year + '</span></span>' +
              '<span class="project__title">' + p.title + '</span>' +
              '<span class="project__desc">' + p.summary + '</span>' +
            '</span>' +
          '</button>' +
        '</li>'
      );
    }).join('');
  }

  /* Filtres ------------------------------------------------------------- */
  var filters = document.querySelectorAll('.filter');
  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var f = btn.dataset.filter;
      filters.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-pressed', on);
      });
      document.querySelectorAll('.project').forEach(function (el) {
        el.hidden = f !== 'all' && el.dataset.type !== f;
      });
    });
  });

  /* Fenêtre de détail + galerie --------------------------------------- */
  var modal = document.getElementById('project-modal');
  var current = null, slide = 1;
  var $ = function (s) { return modal.querySelector(s); };

  function showSlide(n) {
    var p = current;
    slide = ((n - 1 + p.images) % p.images) + 1;
    var img = $('.gallery__img');
    img.src = IMG(p, slide);
    img.alt = p.title + ' — capture ' + slide + ' sur ' + p.images;
    $('.gallery__count').textContent = p.images > 1 ? slide + ' / ' + p.images : '';
  }

  function openProject(p) {
    current = p;
    $('.modal__type').textContent = p.typeLabel + ' · ' + p.year;
    $('#modal-title').textContent = p.title;
    $('.modal__desc').textContent = p.desc;

    var facts = [['Client', p.client], ['Rôle', p.services], ['Période', p.period]];
    $('.modal__facts').innerHTML = facts.filter(function (f) { return f[1]; }).map(function (f) {
      return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>';
    }).join('');

    var stack = $('.modal__stack');
    stack.innerHTML = (p.stack || []).map(function (s) { return '<li>' + s + '</li>'; }).join('');
    stack.hidden = !p.stack;

    var link = $('.modal__link');
    link.hidden = !p.url;
    if (p.url) { link.href = p.url; link.textContent = p.linkLabel || 'Voir le site ↗'; }

    modal.querySelectorAll('.gallery__nav').forEach(function (b) { b.hidden = p.images < 2; });
    showSlide(p.cover || 1);

    if (typeof modal.showModal === 'function') modal.showModal();
    else modal.setAttribute('open', '');
  }

  if (modal) {
    document.addEventListener('click', function (e) {
      var card = e.target.closest('.project__btn');
      if (card) return openProject(PROJECTS[+card.dataset.index]);

      var link = e.target.closest('[data-open]');
      if (link) {
        var p = PROJECTS.filter(function (x) { return x.id === link.dataset.open; })[0];
        if (p) { e.preventDefault(); openProject(p); }
      }
    });
    $('[data-close]').addEventListener('click', function () { modal.close(); });
    $('.gallery__nav--prev').addEventListener('click', function () { showSlide(slide - 1); });
    $('.gallery__nav--next').addEventListener('click', function () { showSlide(slide + 1); });
    modal.addEventListener('click', function (e) { if (e.target === modal) modal.close(); });
    modal.addEventListener('keydown', function (e) {
      if (!current || current.images < 2) return;
      if (e.key === 'ArrowLeft') showSlide(slide - 1);
      if (e.key === 'ArrowRight') showSlide(slide + 1);
    });
  }

  /* Thème clair / sombre ---------------------------------------------- */
  var root = document.documentElement;
  var toggle = document.getElementById('theme-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var dark = root.dataset.theme
        ? root.dataset.theme === 'dark'
        : window.matchMedia('(prefers-color-scheme: dark)').matches;
      root.dataset.theme = dark ? 'light' : 'dark';
      localStorage.setItem('theme', root.dataset.theme);
    });
  }

  /* Copier l'e-mail ---------------------------------------------------- */
  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!navigator.clipboard) return;
      navigator.clipboard.writeText(btn.dataset.copy).then(function () {
        btn.textContent = 'Copié ✓';
        setTimeout(function () { btn.textContent = 'Copier'; }, 1800);
      });
    });
  });

  /* Navigation : bordure au défilement + section courante ------------- */
  var nav = document.querySelector('.nav');
  var onScroll = function () { nav.classList.toggle('is-scrolled', window.scrollY > 8); };
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  var links = document.querySelectorAll('.nav__links a');
  if ('IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        links.forEach(function (a) {
          a.classList.toggle('is-current', a.getAttribute('href') === '#' + en.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    ['experience', 'competences', 'projets', 'contact'].forEach(function (id) {
      var el = document.getElementById(id);
      if (el) spy.observe(el);
    });

    /* Apparition au défilement */
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.reveal').forEach(function (el) { io.observe(el); });
  } else {
    document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('is-visible'); });
  }

  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();
})();
