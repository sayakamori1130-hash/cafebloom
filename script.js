'use strict';

/* =========================================
   ファーストビューの表示アニメーション
   ========================================= */
const hero = document.querySelector('.hero');
if (hero) {
  // 読み込み直後にクラスを付けて、ふわっと表示させる
  requestAnimationFrame(() => {
    hero.classList.add('is-loaded');
  });
}

/* =========================================
   固定ナビ：ファーストビューを過ぎたら背景色を付ける
   ========================================= */
const nav = document.querySelector('.hero__nav');
if (hero && nav) {
  const updateNav = () => {
    // ファーストビューの下端がナビより上に来たら切り替え
    const isPassed = hero.getBoundingClientRect().bottom <= nav.offsetHeight;
    nav.classList.toggle('is-scrolled', isPassed);
  };
  window.addEventListener('scroll', updateNav, { passive: true });
  updateNav();
}

/* =========================================
   スクロールでふわっと表示（お花が咲くアニメーション）
   ========================================= */
const revealItems = document.querySelectorAll('.js-reveal');

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target); // 一度表示したら監視をやめる
      }
    });
  }, {
    threshold: 0.2,
    rootMargin: '0px 0px -40px 0px'
  });

  revealItems.forEach((item) => observer.observe(item));
} else {
  // 古いブラウザでは最初から表示する
  revealItems.forEach((item) => item.classList.add('is-visible'));
}

/* =========================================
   メニューのタブ切り替え
   ========================================= */
const tabs = document.querySelectorAll('.menu__tab');

// 指定したタブを選択状態にして、対応するパネルを表示する
const selectTab = (selectedTab) => {
  tabs.forEach((tab) => {
    const isSelected = tab === selectedTab;
    const panel = document.getElementById(tab.getAttribute('aria-controls'));

    tab.classList.toggle('is-active', isSelected);
    tab.setAttribute('aria-selected', String(isSelected));
    tab.tabIndex = isSelected ? 0 : -1;
    panel.hidden = !isSelected;
  });
};

tabs.forEach((tab, index) => {
  // クリックで切り替え
  tab.addEventListener('click', () => selectTab(tab));

  // キーボードの左右キーでも切り替えられるようにする
  tab.addEventListener('keydown', (event) => {
    let nextIndex = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
    if (nextIndex === null) return;

    event.preventDefault();
    selectTab(tabs[nextIndex]);
    tabs[nextIndex].focus();
  });
});

/* =========================================
   スクロールに合わせて描かれる曲線
   見出しのお花をつなぐように線を引き、スクロール量に合わせて伸ばす
   ========================================= */
const main = document.querySelector('.main');
const lineSvg = document.querySelector('.scroll-line');
const linePath = document.querySelector('.scroll-line__path');

const effect = document.body.dataset.effect; // index.html の <body data-effect="…"> で切り替え

if (effect === 'line' && main && lineSvg && linePath) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pathLength = 0;
  let ticking = false;

  // お花の位置をもとに、線の形を作る
  const buildLine = () => {
    const width = main.clientWidth;
    const height = main.scrollHeight;
    const mainTop = main.getBoundingClientRect().top + window.scrollY;

    lineSvg.setAttribute('width', width);
    lineSvg.setAttribute('height', height);
    lineSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);

    // 線が通る点：見出しのお花の中心
    const flowers = [...document.querySelectorAll('.main .section-flower')].map((flower) => {
      const rect = flower.getBoundingClientRect();
      return {
        x: rect.left + rect.width / 2,
        y: rect.top + window.scrollY - mainTop + rect.height / 2
      };
    });

    // 始点（右上）→ お花 → … → 終点（下の中央）
    const anchors = [{ x: width * 0.9, y: 0 }, ...flowers, { x: width * 0.5, y: height }];

    // お花とお花の間は、左右にゆれながら進む（間が長いほど、ゆれる回数を増やす）
    const swingGap = window.innerHeight * 0.6; // ゆれ1回あたりの高さ
    const points = [anchors[0]];
    let swingLeft = true;
    for (let i = 1; i < anchors.length; i++) {
      const from = anchors[i - 1];
      const to = anchors[i];
      const count = Math.max(1, Math.round((to.y - from.y) / swingGap));
      for (let k = 1; k <= count; k++) {
        points.push({
          x: swingLeft ? width * 0.1 : width * 0.9,
          y: from.y + ((to.y - from.y) * (k - 0.5)) / count
        });
        swingLeft = !swingLeft;
      }
      points.push(to);
    }

    // 点と点をなめらかな曲線でつなぐ
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 1; i < points.length; i++) {
      const p0 = points[i - 1];
      const p1 = points[i];
      const dy = (p1.y - p0.y) * 0.5;
      d += ` C ${p0.x} ${p0.y + dy}, ${p1.x} ${p1.y - dy}, ${p1.x} ${p1.y}`;
    }
    linePath.setAttribute('d', d);

    pathLength = linePath.getTotalLength();
    linePath.style.strokeDasharray = pathLength;
    updateLine();
  };

  // スクロール量に合わせて線を伸ばす
  const updateLine = () => {
    ticking = false;
    if (reduceMotion) {
      linePath.style.strokeDashoffset = 0; // 動きを減らす設定のときは最初から全部表示
      return;
    }
    const mainTop = main.getBoundingClientRect().top;
    const anchor = window.innerHeight * 0.7 - mainTop; // 画面の上から70%の位置まで描く
    const progress = Math.min(Math.max(anchor / main.scrollHeight, 0), 1);
    linePath.style.strokeDashoffset = pathLength * (1 - progress);
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(updateLine);
    }
  }, { passive: true });

  // 画面サイズや写真の読み込みで高さが変わったら、線を引き直す
  new ResizeObserver(() => requestAnimationFrame(buildLine)).observe(main);
  window.addEventListener('load', buildLine);
  buildLine();
}

/* =========================================
   案2：舞う花びら（ファーストビュー〜コンセプトのあいだだけ）
   ========================================= */
const petalLayer = document.querySelector('.petals');
const reduceMotionAll = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (effect === 'petals' && petalLayer && !reduceMotionAll) {
  const PETAL_COUNT = 7; // 花びらの枚数
  const random = (min, max) => min + Math.random() * (max - min);

  for (let i = 0; i < PETAL_COUNT; i++) {
    const petal = document.createElement('span');
    petal.className = 'petal';
    petal.style.setProperty('--x', `${random(5, 95)}%`);
    petal.style.setProperty('--size', `${random(8, 14)}px`);
    petal.style.setProperty('--alpha', random(0.35, 0.6).toFixed(2));
    petal.style.setProperty('--duration', `${random(11, 17)}s`);
    petal.style.setProperty('--delay', `${random(-17, 0)}s`); // マイナスにして最初から画面内に散らす
    petal.style.setProperty('--sway', `${random(30, 70)}px`);
    petal.style.setProperty('--spin', `${random(240, 540)}deg`);
    petalLayer.appendChild(petal);
  }

  const feature = document.querySelector('.feature');
  let petalTicking = false;

  const updatePetals = () => {
    petalTicking = false;
    // コンセプトのセクションを過ぎたら花びらを消す
    const limit = feature ? feature.offsetTop + feature.offsetHeight * 0.4 : window.innerHeight;
    petalLayer.classList.toggle('is-hidden', window.scrollY > limit);
  };

  window.addEventListener('scroll', () => {
    if (!petalTicking) {
      petalTicking = true;
      requestAnimationFrame(updatePetals);
    }
  }, { passive: true });
}

/* =========================================
   案3：背景のお花
   各セクションの背景に大きな薄いお花を置く（回転は style.css のアニメーション）
   ========================================= */
if (effect === 'petals') {
  // 【調整】置く場所と大きさ（top/left/right は各セクション内での位置）
  const bgFlowerSettings = {
    feature: [
      { top: '8%', right: '-18%', size: 'min(70vw, 460px)' },
      { top: '62%', left: '-22%', size: 'min(60vw, 400px)' }
    ],
    menu: [{ top: '30%', right: '-20%', size: 'min(65vw, 420px)' }],
    faq: [{ top: '5%', left: '-18%', size: 'min(55vw, 380px)' }],
    info: [{ top: '40%', right: '-15%', size: 'min(60vw, 400px)' }]
  };

  const svgFlower = `
    <svg class="bg-flower" viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="54" r="40"/><circle cx="144" cy="86" r="40"/><circle cx="127" cy="138" r="40"/>
      <circle cx="73" cy="138" r="40"/><circle cx="56" cy="86" r="40"/>
      <circle class="bg-flower__center" cx="100" cy="100" r="20"/>
    </svg>`;

  Object.entries(bgFlowerSettings).forEach(([id, list]) => {
    const section = document.getElementById(id);
    if (!section) return;
    list.forEach((setting) => {
      section.insertAdjacentHTML('afterbegin', svgFlower);
      const el = section.firstElementChild;
      el.style.setProperty('--size', setting.size);
      ['top', 'left', 'right'].forEach((key) => {
        if (setting[key]) el.style[key] = setting[key];
      });
    });
  });
}
