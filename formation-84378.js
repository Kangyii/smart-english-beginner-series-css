

var RE_WHITESPACE = new RegExp("[" + String.fromCharCode(9, 10, 13, 32) + "]+", "g");

var UNLOCKED_MODULES = ["841416", "878404"]; // à compléter au fur et à mesure des déblocages

// Stats d'un  module à partir du DOM (uniquement dispo sur une page de chapitre)
function getModuleStatsFromDOM(modId) {
var $chapitres = $("[id^='p" + modId + "-']");
if ($chapitres.length === 0) return null;
var total = $chapitres.length;
var done = $chapitres.find('a.menu-page i.fa-check').length;
return { total: total, done: done };
}

// % du module en cours, basé sur le DOM (page de chapitre uniquement)
function getCompletionPct(modId) {
var stats = getModuleStatsFromDOM(modId);
if (!stats || stats.total === 0) return null;
return Math.round((stats.done / stats.total) * 100);
}

// Stats d'un module via AJAX (utilisable partout, y compris sur la home)
function getModuleStatsAsync(modId, callback) {if(document.body.classList.contains('home'))return;var _M=window.__gm||(window.__gm={});
(_M[modId]=_M[modId]||$.get(window.location.origin + '/formation/sommaire/' + modId + '/'))
.done(function(html) {
var $pages = $(html).find('.col-md-9 .media.element.page');
var total = $pages.length;
var done = $pages.filter(':has(.fa-check-circle)').length;
callback({ total: total, done: done });
})
.fail(function(xhr) {
console.error('getModuleStatsAsync échec pour', modId, xhr.status);
});
}

// % global (tous modules débloqués cumulés), via AJAX
function getGlobalCompletionPctAsync(callback) {
var doneTotal = 0;
var totalSum = 0;
var remaining = UNLOCKED_MODULES.length;
if (remaining === 0) { callback(0); return; }

UNLOCKED_MODULES.forEach(function(modId) {
getModuleStatsAsync(modId, function(stats) {
totalSum += stats.total;
doneTotal += stats.done;
remaining--;
if (remaining === 0) {
callback(totalSum > 0 ? Math.round((doneTotal / totalSum) * 100) : 0);
}
});
});
}

function updateChapterState(modId, pageId, estTermine) {
// Mise à jour visuelle immédiate uniquement (icône + rond), Learnybox gère la vraie donnée
var $li = $("#p" + modId + "-" + pageId);
var $icon = $li.find('a.menu-page i.fa-check');
var $checkBtn = $li.find('.se-check-btn');

if (estTermine) {
if ($icon.length === 0) {
$li.find('a.menu-page').prepend('<i class="fa fa-check floatLeft" style="color:white; font-size:16px;"></i>');
}
$checkBtn.addClass('is-done');
} else {
$icon.remove();
$checkBtn.removeClass('is-done');
}

var pct = getCompletionPct(modId);
if (pct !== null) {
$(".nav-prog-pct").text(pct + "%");
$(".se-progress-fill").css("width", pct + "%");
$("#se-topbar-wrap .se-progress-fill").css("width", pct + "%");
$("#se-topbar-wrap .se-progress-pct").text(pct + "%");
}
}

$(document).on('click', '.progression-confirm-form .progression-confirm-button', function() {
var $form = $(this).closest('form.progression-confirm-form');
var pageId = $form.find('input[name="id_page"]').val();
var urlModMatch = window.location.href.match(/idmodule=([0-9]+)/);
var modId = urlModMatch ? urlModMatch[1] : null;
if (!modId || !pageId) return;

var $btnSuccess = $form.find('.btn-success.progression-confirm-button');
var $btnNormal = $form.find('.progression-confirm-button').not('.btn-success');
var seraTermine = !$btnSuccess.hasClass('se-visible');

if (seraTermine) {
$btnSuccess.removeClass('se-hidden').addClass('se-visible');
$btnNormal.removeClass('se-visible').addClass('se-hidden');
} else {
$btnSuccess.removeClass('se-visible').addClass('se-hidden');
$btnNormal.removeClass('se-hidden').addClass('se-visible');
}

updateChapterState(modId, pageId, seraTermine);
});

$(document).ready(function () {

function fitChapterTitle() {
var $h1 = $('.contenu-header h1');
if (!$h1.length || window.innerWidth > 600) return;

var el = $h1[0];
el.style.setProperty('white-space', 'normal', 'important');
el.style.removeProperty('-webkit-line-clamp');
el.style.removeProperty('display');
el.style.removeProperty('overflow');

function nbLignes() {
var range = document.createRange();
range.selectNodeContents(el);
var rects = range.getClientRects();
var tops = {};
for (var i = 0; i < rects.length; i++) {
if (rects[i].height > 0) tops[Math.round(rects[i].top)] = true;
}
return Object.keys(tops).length;
}

var maxSize = 22, minSize = 13, size = maxSize;
el.style.setProperty('font-size', size + 'px', 'important');

while (nbLignes() > 2 && size > minSize) {
size--;
el.style.setProperty('font-size', size + 'px', 'important');
}

if (nbLignes() > 2) {
el.style.setProperty('display', '-webkit-box', 'important');
el.style.setProperty('-webkit-line-clamp', '2', 'important');
el.style.setProperty('-webkit-box-orient', 'vertical', 'important');
el.style.setProperty('overflow', 'hidden', 'important');
}
}

fitChapterTitle();
$(window).on('resize', fitChapterTitle);

$('.progression-confirm-form .progression-confirm-button').each(function() {
var $btn = $(this);
var estVisible = $btn.css('display') !== 'none';
$btn.removeAttr('style');
if (estVisible) {
$btn.addClass('se-visible');
} else {
$btn.addClass('se-hidden');
}
});

// Supprime définitivement le formulaire du haut
$('.menu-sequence-header')
.next('form.progression-confirm-form')
.remove();

// Récupère le formulaire du bas
var $form = $('.menu-sequence-footer')
.prevAll('form.progression-confirm-form')
.first();

function injectCheckButtons() {
$("li[id^='p'] > a.menu-page").each(function() {
var $link = $(this);
if ($link.find('.se-check-btn').length > 0) return;

var isDone = $link.find('i.fa-check').length > 0;
var svg = '<svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';

var $btn = $('<span class="se-check-btn' + (isDone ? ' is-done' : '') + '">' + svg + '</span>');
$link.append($btn);
});
}

injectCheckButtons();

/* ?? Commentaires ?? */
var observer = new MutationObserver(function() {
var btn = document.querySelector("a[onclick*='DisplayMoreComments'], a[onclick*='displayMoreComments'], .more-comments");
if (btn) btn.click();
});
observer.observe(document.body, { childList: true, subtree: true });

/* ?? Select2 ?? */
$('select[name="subject"] option[value="question"]').text("Envoyer un message");
$('select[name="subject"] option[value="pedagogique"]').remove();
$('select[name="subject"] option[value="technique"]').remove();
$('select[name="subject"] option[value="autre"]').remove();
$('select[name="subject"]').trigger('change.select2');
$('select[name="idformation"] option[value=""]').remove();
$('select[name="idformation"] option[value="84488"]').remove();
$('select[name="idformation"]').trigger('change.select2');

/* ?? Bouton signaler ?? */

if ($("body").hasClass("formation")) {
var $titre = $(".contenu-header h1");
if ($titre.length) {
var signalHref = $(".footer-actions .signaler a").attr("href") || "#";

if ($form && $form.length) {
var $wrap = $('<div class="maincontainer formationscorm" style="display:contents;"></div>');
$wrap.insertBefore($titre);
$form.appendTo($wrap).css('order', 98);
}

$titre.before("<a href='" + signalHref + "' class='se-signal-btn' title='Signaler un problème'><i class='fa fa-flag'></i></a>");
}
}

var urlModMatchDesktop = window.location.href.match(/idmodule=([0-9]+)/);
var modIdDesktop = urlModMatchDesktop ? urlModMatchDesktop[1] : null;

if (modIdDesktop) {
var pctDesktop = getCompletionPct(modIdDesktop) || 0;
$(".se-progress-fill").css("width", pctDesktop + "%");
$(".nav-prog-pct").text(pctDesktop + "%");
} else {
getGlobalCompletionPctAsync(function(pctGlobalTop) {
$(".se-progress-fill").css("width", pctGlobalTop + "%");
$(".nav-prog-pct").text(pctGlobalTop + "%");
});
}

/* ?? Messages aléatoires ?? */
if ($("body").hasClass("formation")) {
var messages = [
{ label: "Chat", color: "#ff721f", bg: "#ffd2b8", icon: "fa-comment", text: "Si tu rencontres un problème, n'hésite pas à m'écrire dans le chat en bas à droite" },
{ label: "Commentaires", color: "#ff721f", bg: "#ffd2b8", icon: "fa-commenting", text: 'Mets en pratique rapidement ce que tu apprends dans les chapitres dans la section "Commentaires" en-dessous des chapitres et partage avec les autres de la communauté' },
{ label: "Suggestions", color: "#ff721f", bg: "#ffd2b8", icon: "fa-cogs", text: 'Propose tes idées pour améliorer Smart English en cliquant sur "Suggestions" dans la barre de navigation' },
{ label: "Signale une erreur", color: "#ff721f", bg: "#ffd2b8", icon: "fa-flag", text: "Un problème dans un chapitre ? Signale-le en cliquant sur l'icône du drapeau dans le chapitre en question" }
];

var msg = messages[Math.floor(Math.random() * messages.length)];

$(".se-menu-obj").remove();

var html =
"<div class='se-menu-obj' style='border-left-color:" + msg.color + "'>" +
"<div class='se-menu-obj-icon-wrap' style='background:" + msg.bg + "'>" +
"<i class='fa " + msg.icon + "' style='color:" + msg.color + "'></i>" +
"</div>" +
"<div>" +
"<div class='se-menu-obj-title' style='color:" + msg.color + "'>" + msg.label + "</div>" +
"<div class='se-menu-obj-text'>" + msg.text + "</div>" +
"</div>" +
"</div>";

if (window.innerWidth <= 768 && $(".maincontainer.comments").length) {
$(".maincontainer.comments").before(html);
} else {
$("#main-menu-container").after(html);
}
}

/* ?? Dashboard home ?? */

if ($("body").hasClass("home")) {
var timeSpent = $("#header_progression27723040 .formation-time-infos .nb").text().trim() || "—";
var resumeHref = $("#btn_progression_27723040").attr("href") || "#";
var modMatch = resumeHref.match(/idmodule=([0-9]+)/);
var pageMatch = resumeHref.match(/idpage=([0-9]+)/);
var currentModId = (modMatch && modMatch[1] !== "0") ? modMatch[1] : "841416";
var currentPageId = pageMatch ? pageMatch[1] : "";

if (!currentPageId) {
$(".se-hero-eyebrow").text("Commence ton aventure");
$(".se-hero-title").html("Prêt à te lancer ?<br>Ta série t'attend !");
} else {
$(".se-hero-eyebrow").text("Continue ton aventure");
$(".se-hero-title").html("Reprends là où<br>tu t'es arrêté !");
}

var currentModName = $.trim($("#m" + currentModId + " > a").text().replace(RE_WHITESPACE, " ")) || "Module 1 - Premiers pas";
var currentChapter = currentPageId ? ($("#p" + currentModId + "-" + currentPageId + " a").attr("title") || "") : "";

$("#se-hero-play-btn").attr("href", resumeHref);
$("#se-hero-mod-name").text(currentModName);
$("#se-hero-chap-name").text(currentChapter ? "Chapitre · " + currentChapter : "");
$("#se-hero-time").text(timeSpent);

var moduleImages = {
"841416": "https://da32ev14kd4yl.cloudfront.net/versioned/smart-english/Site/75f4e91c-61a5-4493-a196-edcdcfadbc60.png",
"878404": "https://da32ev14kd4yl.cloudfront.net/versioned/smart-english/Site/c371951f-9117-48b3-b1d6-9a31c9d735a2.png",
"878405": "https://da32ev14kd4yl.cloudfront.net/versioned/smart-english/Landing%20Pages/Early%20Access/beginner-icone-module-3.jpg",
"878406": "https://da32ev14kd4yl.cloudfront.net/versioned/smart-english/Landing%20Pages/Early%20Access/beginner-icone-module-4.jpg"
};
var hero = document.querySelector(".se-hero-dashboard");
if (hero && moduleImages[currentModId]) {
hero.style.backgroundImage = "url('" + moduleImages[currentModId] + "')";
}

['878405', '878406'].forEach(function(modId) {
var $card = $('#se-card-' + modId);
$card.addClass('se-card-locked');
$card.css({ 'pointer-events': 'none', 'opacity': '0.7' });
$('#se-btn-' + modId).replaceWith(
'<div class="se-lock-btn"><i class="fa fa-lock" style="margin-right:6px;"></i>Bientôt disponible</div>'
);
});

if (currentPageId) {
$("#se-card-" + currentModId).addClass("se-card-active");
$("#se-status-" + currentModId).html("<span class='se-status-badge se-status-active'>En cours</span>");
var $activeBtn = $("#se-btn-" + currentModId);
var activeColor = $activeBtn.data("color") || "#ff721f";
$activeBtn.css({ background: activeColor, "border-color": activeColor, color: "#fff", "box-shadow": "0 8px 20px " + activeColor + "44" }).html("<i class='fa fa-play'></i> Continuer");
}

var chargementsRestants = 2;
function verifieChargementTermine() {
chargementsRestants--;
if (chargementsRestants === 0) {
$(".se-hero-dashboard").addClass("se-ready");
}
}

setTimeout(function() {
$(".se-hero-dashboard").addClass("se-ready");
}, 600);

getModuleStatsAsync(currentModId, function(stats) {
var globalPct = stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0;
$("#se-hero-prog-fill").css("width", globalPct + "%");
$("#se-hero-prog-pct").text(globalPct + "%");
$("#se-hero-chapters").text(stats.total);
$("#se-prog-" + currentModId).text(globalPct + "%");
verifieChargementTermine();
});

getGlobalCompletionPctAsync(function(pct) {
$("#se-hero-global-pct").text(pct + "%");
verifieChargementTermine();
});

// ? AJOUTE CE BLOC ICI
var allModuleIds = ['841416', '878404', '878405', '878406'];
allModuleIds.forEach(function(modId) {
getModuleStatsAsync(modId, function(stats) {
$('#se-chap-' + modId).text(stats.total > 0 ? stats.total : "0");
$('#se-prog-' + modId).text((stats.total > 0 ? Math.round((stats.done / stats.total) * 100) : 0) + "%");
});
});
}
});

/* ??????????????????????????????????????????
TABBAR MOBILE
?????????????????????????????????????????? */
(function() {
var BREAKPOINT = 768;

var style = document.createElement('style');
style.textContent = `
    @media (max-width: ${BREAKPOINT}px) {
      .se-tabbar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 9999; background: #ffffff; display: flex; align-items: flex-start; padding: 16px 8px calc(16px + env(safe-area-inset-bottom)); box-shadow: 0 -10px 26px rgba(34,48,71,0.09); }
      .se-tab { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 4px; text-decoration: none; color: #a3adba; font-family: 'Segoe UI', Arial, sans-serif; }
      .se-tab svg { width: 22px; height: 22px; }
      .se-tab span { font-size: 10px; font-weight: 700; }
      .se-tab.se-active { color: #ff721f; }
      .se-fab { position: absolute; top: -24px; left: 50%; transform: translateX(-50%); width: 58px; height: 58px; border-radius: 50%; background: linear-gradient(160deg, #ff721f, #e8611a); display: flex; align-items: center; justify-content: center; box-shadow: 0 10px 20px rgba(255,114,31,0.45), 0 0 0 5px #ffffff; cursor: pointer; }
      .se-fab svg { width: 24px; height: 24px; color: #fff; margin-left: 2px; }
      .se-fab-space { width: 58px; }
      body { padding-bottom: 90px !important; }
    }
    @media (min-width: ${BREAKPOINT + 1}px) {
      .se-tabbar { display: none !important; }
    }
  `;
document.head.appendChild(style);

var tabbarHTML = `
  <div class="se-tabbar" id="se-tabbar">
    <a href="https://www.smartenglish.fr/formation/home/?idformation=84378" class="se-tab se-active">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/></svg>
      <span>Accueil</span>
    </a>
    <div class="se-fab" id="se-fab-continue">
      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
    </div>
    <a href="https://www.smartenglish.fr/formation/profil/" class="se-tab">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-6 8-6s8 2 8 6"/></svg>
      <span>Profil</span>
    </a>
  </div>
`;

document.body.insertAdjacentHTML('beforeend', tabbarHTML);

/* FAB — reprendre le chapitre en cours */
document.getElementById('se-fab-continue').addEventListener('click', function() {
var idmodule = window.location.href.match(/idmodule=([0-9]+)/);
var idpage = window.location.href.match(/idpage=([0-9]+)/);
if (idmodule && idpage) {
// On est déjà sur une page de chapitre : on ne redirige pas, on remonte juste en haut
window.scrollTo(0, 0);
return;
}
var resumeBtn = document.querySelector('#btn_progression_27723040');
if (resumeBtn && resumeBtn.getAttribute('href')) {
window.location.href = resumeBtn.getAttribute('href');
return;
}
window.location.href = 'https://www.smartenglish.fr/formation/home/?idformation=84378';
});

})();

/* ??????????????????????????????????????????
TOPBAR MOBILE
?????????????????????????????????????????? */
(function() {
var BREAKPOINT = 768;
var SERIES_NAME  = 'Beginner Series';
var MODULE_NAME  = 'Survie';
var MODULE_NUMBER = 2;

function getStreakCount() {
var KEY = 'se_streak';
function localDateStr(d) {
var dt = d || new Date();
return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
}
var dates = [];
try { dates = JSON.parse(localStorage.getItem(KEY) || '[]'); } catch(e) {}

// Enregistre la visite du jour, peu importe la page visitée
var today = localDateStr();
if (dates.indexOf(today) === -1) {
dates.push(today);
dates = dates.slice(-90);
try { localStorage.setItem(KEY, JSON.stringify(dates)); } catch(e) {}
}

var set = {};
dates.forEach(function(d) { set[d] = true; });
var streak = 0;
var d = new Date();
d.setHours(0, 0, 0, 0);
while (set[localDateStr(d)]) {
streak++;
d.setDate(d.getDate() - 1);
}
return streak;
}

var STREAK_COUNT = getStreakCount();

var style = document.createElement('style');
style.textContent = `
    @media (max-width: ${BREAKPOINT}px) {
      #line5525853 { display: none !important; }
      .se-topbar-wrap { position: fixed; top: 0; left: 0; right: 0; z-index: 9999; background: linear-gradient(90deg, #ff721f 0%, #ff973c 100%); font-family: 'Lato', sans-serif; }
      .se-topbar { padding: 16px 18px 12px; display: flex; align-items: center; justify-content: space-between; }
      .se-brand { display: flex; align-items: center; gap: 10px; }
   .se-logo-img { height: 15px !important; width: auto !important; max-width: 50px !important; flex-shrink: 0; display: block; }
      .se-series-name { color: #ffffff; font-size: 13px; font-weight: 700; }
      .se-top-actions { display: flex; align-items: center; gap: 10px; }
      .se-streak { display: flex; align-items: center; gap: 4px; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.25); padding: 5px 9px; border-radius: 20px; }
      .se-streak svg { width: 14px; height: 14px; }
      .se-streak span { color: #ffffff; font-size: 12px; font-weight: 700; }
      .se-avatar { width: 42px; height: 42px; border-radius: 50%; background: rgba(255,255,255,0.15); border: 1px solid rgba(255,255,255,0.25); display: flex; align-items: center; justify-content: center; color: #ffffff; overflow: hidden; }
      .se-avatar svg { width: 22px; height: 22px; }
      .se-progress-bloc { margin: 0 18px 14px; }
      .se-progress-row { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
      .se-progress-track { flex: 1; height: 5px; background: rgba(255,255,255,0.25); border-radius: 999px; overflow: hidden; }
      .se-progress-fill { height: 100%; background: #ffffff; border-radius: 999px; box-shadow: 0 0 8px rgba(255,255,255,0.4); transition: width 0.6s ease; }
      .se-progress-pct { font-size: 12px; font-weight: 700; color: #ffffff; min-width: 28px; text-align: right; }
      .se-module-caption { color: rgba(255,255,255,0.85); font-size: 12px; font-weight: 400; }
      .se-module-caption b { color: #ffffff; font-weight: 700; }
    }
    @media (min-width: ${BREAKPOINT + 1}px) {
      .se-topbar-wrap { display: none !important; }
    }
  `;
document.head.appendChild(style);

var topbarHTML = `
    <div class="se-topbar-wrap" id="se-topbar-wrap">
      <div class="se-topbar">
        <div class="se-brand">
          <img src="https://da32ev14kd4yl.cloudfront.net/versioned/smart-english/Branding/logo%20smart%20english%20v9%20transparent.png" class="se-logo-img" alt="Smart English">
          <span class="se-series-name">${SERIES_NAME}</span>
        </div>
        <div class="se-top-actions">
          <div class="se-streak">
            <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2"><path d="M12 2s-5 6-5 11a5 5 0 0010 0c0-2-1-3-1-3s-.5 2-2 2c-2 0-2-2-2-3 0-2 2-4 2-4z"/></svg>
            <span>${STREAK_COUNT}</span>
          </div>
        <a href="https://www.smartenglish.fr/formation/profil/" class="se-avatar" id="se-avatar-img"></a>
        </div>
      </div>
      <div class="se-progress-bloc">
        <div class="se-progress-row">
          <div class="se-progress-track"><div class="se-progress-fill" style="width: 0%"></div></div>
          <div class="se-progress-pct">0%</div>
        </div>
        <div class="se-module-caption"> <b>Module ${MODULE_NUMBER}—${MODULE_NAME}</div>
      </div>
    </div>
  `;
document.body.insertAdjacentHTML('afterbegin', topbarHTML);

function ajustePaddingTop() {
if (window.innerWidth <= BREAKPOINT) {
var h = document.getElementById('se-topbar-wrap').offsetHeight;
document.body.style.paddingTop = h + 'px';
} else {
document.body.style.paddingTop = '';
}
}
ajustePaddingTop();
window.addEventListener('resize', ajustePaddingTop);

$(document).ready(function() {

var modNames = {
"841416": "Premiers pas",
"878404": "Survie",
"878405": "Vie sociale",
"878406": "Vie professionnelle"
};
var modNumbers = { "841416": 1, "878404": 2, "878405": 3, "878406": 4 };
var urlModMatch = window.location.href.match(/idmodule=([0-9]+)/);
var urlPageMatch = window.location.href.match(/idpage=([0-9]+)/);
var currentModIdProg = urlModMatch ? urlModMatch[1] : null;
var currentPageIdProg = urlPageMatch ? urlPageMatch[1] : null;

var pctAAfficher = null;
var modIdAAfficher = null;
var modNameAAfficher = null;

if (currentModIdProg) {
var modNameLive = $.trim($("#m" + currentModIdProg + " > a").text().replace(RE_WHITESPACE, " "));
var pctModule = getCompletionPct(currentModIdProg);
var modNameAAfficher = modNameLive || modNames[currentModIdProg] || MODULE_NAME;

if (pctModule !== null) {
$(".se-progress-fill").css("width", pctModule + "%");
$(".se-progress-pct").text(pctModule + "%");
}
var currentModNumber = modNumbers[currentModIdProg] || MODULE_NUMBER;
$(".se-module-caption").html("Module " + currentModNumber + " — <b>" + modNameAAfficher + "</b>");
} else {
getGlobalCompletionPctAsync(function(pctGlobal) {
$(".se-progress-fill").css("width", pctGlobal + "%");
$(".se-progress-pct").text(pctGlobal + "%");
});
$(".se-module-caption").html("<b>Progression totale de la série en cours</b>");
}

function syncAvatar(tentative) {
var $profileImgDiv = $('.avatar.dropdown a.dropdown-toggle div[style*="background-image"]').first();

if ($profileImgDiv.length) {
var bgImg = $profileImgDiv.css('background-image');
var start = bgImg.indexOf('(');
var end = bgImg.lastIndexOf(')');

if (start > -1 && end > start) {
var url = bgImg.substring(start + 1, end).trim();

if ((url.charAt(0) === '"' && url.charAt(url.length - 1) === '"') ||
(url.charAt(0) === "'" && url.charAt(url.length - 1) === "'")) {
url = url.substring(1, url.length - 1);
}

$('#se-avatar-img').css({
'background-image': 'url("' + url + '")',
'background-size': 'cover',
'background-position': 'center',
'background-repeat': 'no-repeat'
});
return;
}
}

if (tentative < 10) {
setTimeout(function () {
syncAvatar(tentative + 1);
}, 300);
}
}

syncAvatar(0);

});
})();

(function () {
var KEY = 'se_streak';
function localDateStr(d) {
var dt = d || new Date();
return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
}
function getData() {
try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch(e) { return []; }
}
function saveToday() {
var dates = getData();
var t = localDateStr();
if (dates.indexOf(t) === -1) {
dates.push(t);
dates = dates.slice(-90);
try { localStorage.setItem(KEY, JSON.stringify(dates)); } catch(e) {}
}
}
function calcStreak(dates) {
var set = {};
dates.forEach(function(d) { set[d] = true; });
var streak = 0;
var d = new Date();
d.setHours(0, 0, 0, 0);
while (set[localDateStr(d)]) {
streak++;
d.setDate(d.getDate() - 1);
}
return streak;
}
function getWeek(dates) {
var set = {};
dates.forEach(function(d) { set[d] = true; });
var today = new Date();
today.setHours(0, 0, 0, 0);
var dow = today.getDay();
var monday = new Date(today);
monday.setDate(today.getDate() - ((dow + 6) % 7));
var labels = ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'];
var result = [];
for (var i = 0; i < 7; i++) {
var d = new Date(monday);
d.setDate(monday.getDate() + i);
result.push({
label: labels[i],
done: !!set[localDateStr(d)],
isToday: localDateStr(d) === localDateStr(),
future: d > today
});
}
return result;
}

saveToday();
var dates = getData();
var streak = calcStreak(dates);
var week = getWeek(dates);

var numEl = document.getElementById('se-streak-num');
if (numEl) numEl.textContent = streak + (streak > 1 ? ' jours' : ' jour');

var weekEl = document.getElementById('se-streak-week');
if (weekEl) {
week.forEach(function(day) {
var wrap = document.createElement('div');
wrap.className = 'se-streak-day';
var label = document.createElement('div');
label.className = 'se-streak-day-label';
label.textContent = day.label;
var dot = document.createElement('div');
var classes = 'se-streak-dot';
if (day.done) classes += ' done';
else if (day.isToday) classes += ' today';
dot.className = classes;
wrap.appendChild(label);
wrap.appendChild(dot);
weekEl.appendChild(wrap);
});
}
})();

/* =====================================================================
FREEMIUM — verrouillage de la suite après « Parle de ta routine matinale »
Groupe concerné : « Freemium » (ID 98099)
---------------------------------------------------------------------
Repère utilisé : LearnyBox ne transmet pas le groupe du membre à la page.
Freemium a accès aux mêmes pages que les groupes payants, SAUF aux
5 épisodes de la mini-série. Donc : le membre voit le module 1 mais pas
l'épisode 1 de la mini-série  =>  il est dans le groupe Freemium.
/!\ Si tu modifies les pages ouvertes à Freemium ou aux groupes payants,
vérifie que ce repère est toujours valable.
===================================================================== */
(function ($) {
var FM = {
repereModule1: "4717925",  // « Dire salut » (module 1) : visible par tous les inscrits au module 1
reperePayant:  "5012058",  // « Episode 1 » (mini-série) : visible par les groupes payants, PAS par Freemium
pagesBloquees: [
"4915627", // Fréquence
"4915628", // Décris tes goûts
"4915642", // Prononciation
"4915630", // Parle des goûts d'un ami
"4915631", // Parle de ce que tu aimes faire ou pas
"4915641", // Prononciation
"4915632", // Parle de la routine d'un ami
"4915633", // Parler de sa pratique de l'anglais
"4915643"  // Prononciation
],
modulesBloques:["878404","878405","878406"], // Module 2 - Survie
offreUrl: "https://www.smartenglish.fr/beginner-series-early-access/",
cacheKey: "se_fm_status",
applique: false
};

/* ---------- Détection du groupe Freemium ---------- */
function estFreemium(ids) {
return ids.indexOf(FM.repereModule1) !== -1 && ids.indexOf(FM.reperePayant) === -1;
}
function idsDepuisDom() {
var ids = [];
$('li[id^="p"]').each(function () {
var m = this.id.match(/^p\d+-(\d+)$/);
if (m) ids.push(m[1]);
});
return ids;
}
function idsDepuisHtml(html) {
var ids = [], re = /id="p\d+-(\d+)"/g, m;
while ((m = re.exec(html))) ids.push(m[1]);
return ids;
}
function memoriser(statut) {
try { sessionStorage.setItem(FM.cacheKey, statut ? "1" : "0"); } catch (e) {}
}
function lireMemoire() {
try { return sessionStorage.getItem(FM.cacheKey); } catch (e) { return null; }
}

/* ---------- Règles de blocage ---------- */
function param(url, nom) {
var m = (url || "").match(new RegExp("[?&]" + nom + "=([0-9]+)"));
return m ? m[1] : null;
}
function estBloquee(idpage, idmodule) {
if (idpage && FM.pagesBloquees.indexOf(String(idpage)) !== -1) return true;
if (idmodule && FM.modulesBloques.indexOf(String(idmodule)) !== -1) return true;
if (idpage) {
for (var i = 0; i < FM.modulesBloques.length; i++) {
if (document.getElementById("p" + FM.modulesBloques[i] + "-" + idpage)) return true;
}
}
return false;
}
function lienBloque(href) {
if (!href) return false;
if (estBloquee(param(href, "idpage"), param(href, "idmodule"))) return true;
for (var i = 0; i < FM.modulesBloques.length; i++) {
if (href.indexOf("/sommaire/" + FM.modulesBloques[i]) !== -1) return true;
}
return false;
}

/* ---------- Affichage ---------- */
function injecterCss() {
if (document.getElementById("se-fm-css")) return;
var css = ""
+ ".se-fm-locked > a{opacity:.55;}"
+ ".se-fm-locked > a .se-fm-ico{margin-left:6px;color:#FF721F;}"
+ ".se-fm-panel{max-width:640px;margin:40px auto;padding:36px 28px;border-radius:18px;background:#fff;"
+   "box-shadow:0 10px 30px rgba(0,0,0,.08);text-align:center;}"
+ ".se-fm-panel .se-fm-lock{font-size:42px;line-height:1;margin-bottom:12px;}"
+ ".se-fm-panel h2{margin:0 0 14px;font-size:26px;}"
+ ".se-fm-panel p{font-size:17px;line-height:1.6;margin:0 0 14px;}"
+ ".se-fm-btn{display:inline-block;margin-top:10px;padding:14px 30px;border-radius:999px;background:#FF721F;"
+   "color:#fff !important;font-weight:700;text-decoration:none !important;}"
+ ".se-fm-btn:hover{opacity:.9;}"
+ ".se-fm-overlay{position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(15,23,42,.6);z-index:99999;"
+   "display:flex;align-items:center;justify-content:center;padding:16px;}"
+ ".se-fm-overlay .se-fm-panel{margin:0;position:relative;}"
+ ".se-fm-close{position:absolute;top:10px;right:16px;font-size:26px;cursor:pointer;color:#999;line-height:1;}";
$('<style id="se-fm-css">').text(css).appendTo("head");
}
function panneau(avecFermeture) {
return '<div class="se-fm-panel">'
+ (avecFermeture ? '<span class="se-fm-close" aria-label="Fermer">&times;</span>' : "")
+ '<div class="se-fm-lock"><i class="fa fa-lock" style="color:#FF721F;"></i></div>'
+ "<h2>La suite de l'aventure t'attend !</h2>"
+ "<p>Nicolas passera son test d'anglais à la fin du module 1… et c'est peut-être sa seule chance "
+ "de décrocher le stage de ses rêves. Il compte sur toi pour la suite !</p>"
+ "<p>Ton accès gratuit s'arrête ici. Débloque la Beginner Series pour continuer l'aventure "
+ "et garder le rythme pendant que ton cerveau est lancé.</p>"
+ "</div>";
}
function ouvrirOverlay() {
if ($(".se-fm-overlay").length) return;
var $o = $('<div class="se-fm-overlay">' + panneau(true) + "</div>").appendTo("body");
$o.on("click", function (e) {
if (e.target === this || $(e.target).hasClass("se-fm-close")) $o.remove();
});
}

function appliquer() {
if (FM.applique) return;
FM.applique = true;
injecterCss();

// 1. Menu : cadenas sur les chapitres verrouillés
var sel = FM.pagesBloquees.map(function (id) { return 'li[id$="-' + id + '"]'; });
FM.modulesBloques.forEach(function (mod) { sel.push('li[id^="p' + mod + '-"]'); });
$(sel.join(",")).addClass("se-fm-locked").each(function () {
var $a = $(this).children("a").first();
if (!$a.find(".se-fm-ico").length) $a.append('<i class="fa fa-lock se-fm-ico"></i>');
});
FM.modulesBloques.forEach(function (mod) {
$("#m" + mod).addClass("se-fm-locked");
});

// 2. Tout clic vers une page verrouillée (menu, bouton « Suite », liens…) ouvre le message
document.addEventListener("click", function (e) {
var a = e.target.closest ? e.target.closest("a") : null;
if (a && lienBloque(a.getAttribute("href"))) {
e.preventDefault();
e.stopPropagation();
ouvrirOverlay();
}
}, true);

// 3. Page verrouillée ouverte directement (lien, favori…) : contenu remplacé
if (estBloquee(param(window.location.search, "idpage"), param(window.location.search, "idmodule"))) {
$("#formation > .col-md-8").html(panneau(false));
}

// 4. Accueil : cartes des modules verrouillés (2, 3 et 4)
function cartes() {
FM.modulesBloques.forEach(function (mod) {
var $card = $("#se-card-" + mod);
if (!$card.length) return;
$card.addClass("se-card-locked").css({ "pointer-events": "", "opacity": "" });
if ($card.find(".se-fm-unlock").length) return;
var $btn = $("#se-btn-" + mod);
if (!$btn.length) $btn = $card.find(".se-lock-btn");
$btn.replaceWith(
'<a class="se-lock-btn se-fm-unlock" href="#"><i class="fa fa-lock" style="margin-right:6px;"></i>Débloquer la suite</a>'
);
});
}
$(document).on("click", ".se-fm-unlock", function (e) { e.preventDefault(); e.stopPropagation(); ouvrirOverlay(); });
cartes();
[600, 1500, 3000, 6000].forEach(function (t) { setTimeout(cartes, t); });

// 5. Menu : bulle des modules 3 et 4, même message que pour le module 2
var MSG_MODULES = {
m878405: "Tu dois d'abord terminer le module 2 pour accéder au module 3",
m878406: "Tu dois d'abord terminer le module 3 pour accéder au module 4"
};
window.addEventListener("click", function (e) {
var li = e.target.closest ? e.target.closest("li[id]") : null;
if (!li || !MSG_MODULES[li.id]) return;
setTimeout(function () {
var tip = document.querySelector(".se-lock-tip");
if (tip) tip.textContent = MSG_MODULES[li.id];
}, 0);
}, true);

// 6. Barres de progression : cadenas au niveau de la fin de l'essai (épisode 7)
var BARLOCK_CSS = '.se-fm-barlock{position:absolute;top:-3px;bottom:-3px;width:3px;margin-left:-1.5px;border-radius:2px;background:#fff;box-shadow:0 0 3px rgba(0,0,0,.35);z-index:5;pointer-events:none}.se-fm-barlock i{position:absolute;bottom:100%;left:50%;transform:translateX(-50%);margin-bottom:3px;color:#fff;font-size:12px;line-height:1;text-shadow:0 0 3px rgba(0,0,0,.35)}';
if (!document.getElementById('se-fm-barlock-css')) { var st = document.createElement('style'); st.id = 'se-fm-barlock-css'; st.textContent = BARLOCK_CSS; document.head.appendChild(st); }
function statsModule(modId, cb) {
$.get(window.location.origin + '/formation/sommaire/' + modId + '/').done(function (html) {
var $p = $(html).find('.col-md-9 .media.element.page');
var bloquees = 0;
$p.each(function () {
var h = $(this).find('a[href*="idpage"]').attr('href') || '';
var m = h.match(/idpage=(\d+)/);
if (m && FM.pagesBloquees.indexOf(m[1]) !== -1) bloquees++;
});
cb({ total: $p.length, bloquees: bloquees });
});
}
function poserCadenas(fills, pct) {
Array.prototype.forEach.call(fills, function (fill) {
var bar = fill.parentElement;
if (!bar) return;
if (getComputedStyle(bar).position === 'static') bar.style.position = 'relative';
bar.style.overflow = 'visible';
var mk = bar.querySelector('.se-fm-barlock');
if (!mk) { mk = document.createElement('span'); mk.className = 'se-fm-barlock'; mk.innerHTML = '<i class="fa fa-lock"></i>'; bar.appendChild(mk); }
mk.style.left = pct + '%';
});
}
var mod = (window.location.search.match(/idmodule=(\d+)/) || [])[1];
var POS = { module: 53, serie: 25 };
try { var c = JSON.parse(localStorage.getItem('se_fm_barlock') || 'null'); if (c && c.module) POS = c; } catch (e) {}
function appliquerCadenas() {
if (mod === '841416') {
poserCadenas(document.querySelectorAll('.se-progress-fill'), 35); // volontairement avant la moitié du module
} else if (!mod || mod === '0') {
poserCadenas(document.querySelectorAll('.se-progress-fill, #se-hero-prog-fill'), POS.serie);
}
}
function majPositions(t1, b1, t2) {
if (!t1) return;
var libres = t1 - (b1 || FM.pagesBloquees.length);
POS = { module: Math.round((libres / t1) * 100), serie: Math.round((libres / (t1 + (t2 || 0))) * 100) };
try { localStorage.setItem('se_fm_barlock', JSON.stringify(POS)); } catch (e) {}
appliquerCadenas();
}
// Affichage immédiat (positions mémorisées), en même temps que la barre
appliquerCadenas();
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', appliquerCadenas);
var obs = new MutationObserver(function () { appliquerCadenas(); });
obs.observe(document.documentElement, { childList: true, subtree: true });
setTimeout(function () { obs.disconnect(); }, 8000);
// Calcul exact depuis le menu (pages de chapitre), sinon en arrière-plan
var li1 = document.querySelectorAll('li[id^="p841416-"]').length;
var li2 = document.querySelectorAll('li[id^="p878404-"]').length;
if (li1) {
var b1 = FM.pagesBloquees.filter(function (id) { return document.querySelector('li[id="p841416-' + id + '"]'); }).length;
majPositions(li1, b1, li2);
} else {
statsModule('841416', function (m1) { statsModule('878404', function (m2) { majPositions(m1.total, m1.bloquees, m2.total); }); });
}
}

/* ---------- Lancement ---------- */
function lancer(statut) { if (statut) appliquer(); }

var ids = idsDepuisDom();
if (ids.length) {
var statut = estFreemium(ids);
memoriser(statut);
lancer(statut);
} else {
// Pages sans menu (accueil) : on lit le menu de la formation en arrière-plan
var cache = lireMemoire();
if (cache !== null) lancer(cache === "1"); else
$.get(window.location.origin + "/formation/formation/84378/").done(function (html) {
var s = estFreemium(idsDepuisHtml(html));
memoriser(s);
lancer(s);
});
}
})(jQuery);
/* =================== FIN FREEMIUM =================== */

/* ===================================================================
MOT DE PASSE SOUS L'ÉPISODE 1 (version sombre, incrusté dans la vidéo — remplace l'encart blanc sous le SCORM)
Bloc affiché sous la vidéo de l'épisode 1 tant que le membre n'a pas créé
son mot de passe (= pas encore dans le groupe « Mot de passe créé », qui
donne accès à la page 5069078). Test : ajouter ?se_pwd=1 à l'URL.
=================================================================== */
(function () {
var EP1 = "5012058", PAGE_OK = "5069077", PAGE_GROUPE = "5069078", KEY = "se_welcome_pwd_ok_v2";
// toutes les pages de la formation (plus seulement l'épisode 1), tant que le mot de passe n'est pas créé
if (/^\/app\//.test(location.pathname) || !/^\/formation\/formation\/84378\//.test(location.pathname)) return;
var PID = (location.search.match(/[?&]idpage=(\d+)/) || [])[1];
if (!PID || PID === PAGE_OK || PID === PAGE_GROUPE || PID === "4720248") return;
var force = /[?&]se_pwd=1/.test(window.location.search);
if (!force) {
try { if (localStorage.getItem(KEY)) return; } catch (e) {}
}
var CSS =
'#se-ep1-pwd{position:relative;z-index:2;margin:36px 0 28px;padding:22px 24px;background:#221611;border:1px solid rgba(255,114,31,.45);border-radius:14px;font-family:Lato,"Segoe UI",Helvetica,Arial,sans-serif;box-sizing:border-box;display:flex;gap:18px;align-items:center;flex-wrap:wrap}' +
'#se-ep1-pwd .se-p-txt{flex:1 1 300px;min-width:0}' +
'#se-ep1-pwd .se-p-form{flex:1 1 380px;min-width:0}' +
'#se-ep1-pwd .se-p-t{font-size:18px;font-weight:900;color:#fff;margin:0 0 4px}' +
'#se-ep1-pwd .se-p-s{font-size:14px;color:rgba(255,255,255,.7);margin:0;line-height:1.5}' +
'#se-ep1-pwd .se-p-line{display:flex;gap:8px;align-items:stretch}' +
'#se-ep1-pwd .se-p-row{position:relative;flex:1;min-width:0}' +
'#se-ep1-pwd input{width:100%;box-sizing:border-box;padding:12px 44px 12px 14px;border:1.5px solid rgba(255,255,255,.25);border-radius:10px;font-size:15px;font-family:inherit;background:rgba(0,0,0,.35);color:#fff!important;outline:none}' +
'#se-ep1-pwd input::placeholder{color:rgba(255,255,255,.45)}' +
'#se-ep1-pwd input:focus{border-color:#ff721f;box-shadow:0 0 0 4px rgba(255,114,31,.2)}' +
'#se-ep1-pwd input.se-p-saved{border-color:#22A45D;background:rgba(34,164,93,.12)}' +
'#se-ep1-pwd .se-p-eye{position:absolute;right:4px;top:50%;transform:translateY(-50%);border:0;background:none;color:rgba(255,255,255,.6);cursor:pointer;padding:8px;line-height:0}' +
'#se-ep1-pwd .se-p-ok{flex-shrink:0;border:0;border-radius:10px;padding:0 20px;min-height:46px;font-size:14px;font-weight:900;font-family:inherit;color:#fff;background:#ff721f;cursor:pointer}' +
'#se-ep1-pwd .se-p-ok:disabled{opacity:.7;cursor:default}#se-ep1-pwd .se-p-ok.se-p-done{background:#22A45D;opacity:1}' +
'#se-ep1-pwd .se-p-hint{font-size:12px;color:rgba(255,255,255,.5);margin-top:6px}' +
'#se-ep1-pwd .se-p-msg{font-size:13px;min-height:18px;margin-top:4px;color:rgba(255,255,255,.75)}' +
'#se-ep1-pwd .se-p-msg.err{color:#ff8a7a}#se-ep1-pwd .se-p-msg.ok{color:#5fd68f;font-weight:700}' +
'.s2-stage>#se-ep1-pwd{position:absolute;left:40px;top:50%;transform:translateY(-50%);z-index:14;margin:0;width:min(400px,42%);padding:18px 20px;flex-direction:column;align-items:stretch;gap:12px;background:rgba(20,10,5,.78);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-color:rgba(255,114,31,.6);box-shadow:0 12px 40px rgba(0,0,0,.45);transition:opacity .35s}' +
'.s2-stage>#se-ep1-pwd .se-p-txt,.s2-stage>#se-ep1-pwd .se-p-form{flex:none}' +
'.s2-stage>#se-ep1-pwd .se-p-t{font-size:17px}.s2-stage>#se-ep1-pwd .se-p-s{font-size:13px}' +
'.s2-stage:not(:has(>.s2-start))>#se-ep1-pwd:not(.se-p-keep),.s2-stage:has(.s2-layer.on,.s2-ov.on,.s2-end.on)>#se-ep1-pwd{opacity:0;pointer-events:none}' +
'#sea-info>#se-ep1-pwd{margin:0 0 18px}' +
'@media (max-width:600px){#se-ep1-pwd{padding:18px}#se-ep1-pwd .se-p-line{flex-direction:column}#se-ep1-pwd .se-p-ok{min-height:44px}}';
var EYE = "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z'/><circle cx='12' cy='12' r='3'/></svg>";
var EYE_OFF = "<svg width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='currentColor' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M3 3l18 18'/><path d='M10.6 6.1A10.6 10.6 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.2 3.9M6.6 6.6A17 17 0 0 0 2 12s3.5 6 10 6a9.8 9.8 0 0 0 5.4-1.6'/><path d='M9.9 9.9a3 3 0 0 0 4.2 4.2'/></svg>";

function aDejaMdp() { return !!PAGE_GROUPE && !!document.querySelector('a[href*="idpage=' + PAGE_GROUPE + '"]'); }

function poser() {
if (document.getElementById("se-ep1-pwd")) return true;
var com = document.querySelector('.sea-com') || document.querySelector('.box-masonry:has(.comments)');
var lecteur = !!document.querySelector('.sequence .s2 .s2-stage');
if (!com && !lecteur) { var seq = document.querySelector('#formation .sequence') || document.querySelector('.sequence'); if (!seq || document.readyState === 'loading') return false; com = { parentNode: { insertBefore: function (el) { seq.appendChild(el); } } }; } // page sans commentaires : en bas du contenu
if (!com || !com.parentNode) return false;
if (!force && aDejaMdp()) { try { localStorage.setItem(KEY, "1"); } catch (e) {} return true; }
if (!document.getElementById("se-ep1-pwd-css")) { var st = document.createElement("style"); st.id = "se-ep1-pwd-css"; st.textContent = CSS; document.head.appendChild(st); }
var box = document.createElement("div");
box.id = "se-ep1-pwd";
box.innerHTML =
'<div class="se-p-txt"><div class="se-p-t">&#128273; Cr&eacute;e ton mot de passe</div>' +
'<div class="se-p-s">Pour retrouver Nicolas et ta progression quand tu veux.</div></div>' +
'<div class="se-p-form"><div class="se-p-line"><div class="se-p-row"><input type="password" id="se-p-in" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="Ton mot de passe" autocomplete="new-password" aria-label="Ton mot de passe"><button type="button" class="se-p-eye" aria-label="Afficher le mot de passe">' + EYE + '</button></div>' +
'<button type="button" class="se-p-ok">Valider</button></div>' +
'<div class="se-p-hint">8 caract&egrave;res minimum</div>' +
'<div class="se-p-msg" aria-live="polite"></div></div>';
com.parentNode.insertBefore(box, com);
// sur ordi : l'encart est incrusté dans la vidéo (à gauche, centré verticalement, avant le lancement) ; sur mobile : sous la vidéo
function caser() {
var st = document.querySelector('.sequence .s2 .s2-stage'), c2 = document.querySelector('.sea-com') || com;
var ordi = document.documentElement.clientWidth >= 992, inf = document.getElementById('sea-info');
if (ordi && st && st.getBoundingClientRect().height >= 620) { if (box.parentNode !== st) st.appendChild(box); } // assez de hauteur : dans la vidéo, sinon sous la vidéo
else if (!ordi && inf && inf.parentNode !== st) { if (inf.lastElementChild !== box) inf.appendChild(box); } // mobile : sous le résumé de l'épisode
else if (c2 && c2.parentNode && box.nextSibling !== c2) c2.parentNode.insertBefore(box, c2);
}
caser(); addEventListener('resize', caser);
var nC = 0, iC = setInterval(function () { caser(); if (++nC > 20) clearInterval(iC); }, 500);
// pendant la saisie, l'encart reste visible même si la vidéo a été lancée
box.addEventListener('focusin', function () { box.classList.add('se-p-keep'); });
box.addEventListener('focusout', function () { setTimeout(function () { if (box.contains(document.activeElement)) return; var p = box.querySelector('#se-p-in'); if (!p.value || p.readOnly) box.classList.remove('se-p-keep'); }, 300); });

var pIn = box.querySelector("#se-p-in"), pMsg = box.querySelector(".se-p-msg"), pBtn = box.querySelector(".se-p-ok");
box.querySelector(".se-p-eye").addEventListener("click", function () {
var montrer = pIn.type === "password"; pIn.type = montrer ? "text" : "password"; this.innerHTML = montrer ? EYE_OFF : EYE;
});
function pErr(t) { pMsg.className = "se-p-msg err"; pMsg.innerHTML = t; }
function enregistrer() {
var a = pIn.value;
if (a.length < 8) { pErr("Ton mot de passe doit faire au moins 8 caract&egrave;res."); pIn.focus(); return; }
pBtn.disabled = true; pBtn.textContent = "..."; pMsg.className = "se-p-msg"; pMsg.innerHTML = "Enregistrement&hellip;";
fetch("/formation/profil/password/", { credentials: "include" })
.then(function (r) { return r.text(); })
.then(function (h) {
var d = new DOMParser().parseFromString(h, "text/html");
var f = d.querySelector('input[name="password1"]'); f = f && f.form;
if (!f) throw new Error("form");
var fd = new FormData();
Array.prototype.forEach.call(f.querySelectorAll('input[type="hidden"]'), function (x) { fd.append(x.name, x.value); });
fd.set("password1", a); fd.set("password2", a);
return fetch(f.getAttribute("action") || "/formation/profil/password/", { method: "POST", body: fd, credentials: "include" });
})
.then(function (r) { return r.text(); })
.then(function (h) {
var d = new DOMParser().parseFromString(h, "text/html");
var bad = d.querySelector(".alert-danger, .alert-error, .has-error .help-block");
if (bad && bad.textContent.trim()) { var e = new Error("refus"); e.txt = bad.textContent.trim(); throw e; }
try { localStorage.setItem(KEY, "1"); } catch (e) {}
// visite de la page « Validation mot de passe » : la règle LearnyBox met le membre dans le groupe « Mot de passe créé »
if (PAGE_OK) try { var fr = document.createElement("iframe"); fr.style.display = "none"; fr.src = "/formation/formation/84378/?idmodule=897263&idpage=" + PAGE_OK; document.body.appendChild(fr); } catch (e) {}
pIn.readOnly = true; pIn.classList.add("se-p-saved");
pBtn.innerHTML = "&#10003;"; pBtn.classList.add("se-p-done");
pMsg.className = "se-p-msg ok"; pMsg.innerHTML = "&#10003; Mot de passe enregistr&eacute;&nbsp;! Tu pourras te connecter avec ton adresse mail et ce mot de passe.";
})
.catch(function (e) {
pBtn.disabled = false; pBtn.textContent = "Valider";
if (e && e.message === "refus") pErr(e.txt);
else pErr("Oups, &ccedil;a n&rsquo;a pas march&eacute;. R&eacute;essaie dans un instant.");
});
}
pBtn.addEventListener("click", enregistrer);
pIn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); enregistrer(); } });
return true;
}
function go() { if (!poser()) { [300, 1000, 2500, 5000].forEach(function (t) { setTimeout(poser, t); }); } }
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
/*                FIN MOT DE PASSE SOUS L'ÉPISODE 1                */

/* ===== BOUTON PLAY BRILLANT - play du haut (accueil) ===== */
(function () {
var css = '#se-hero-play-btn{position:relative;animation:seHeroBeat 1.8s ease-in-out infinite}' +
'#se-hero-play-btn::before,#se-hero-play-btn::after{content:"";position:absolute;inset:0;border-radius:50%;border:3px solid #ff721f;pointer-events:none;animation:seHeroRing 1.8s ease-out infinite}' +
'#se-hero-play-btn::after{animation-delay:.9s}' +
'@keyframes seHeroRing{0%{transform:scale(1);opacity:.85}100%{transform:scale(1.9);opacity:0}}' +
'@keyframes seHeroBeat{0%,100%{transform:scale(1)}50%{transform:scale(1.07)}}';
var s = document.createElement('style');
s.id = 'se-play-glow';
s.textContent = css;
document.head.appendChild(s);
})();
/* ===== FIN BOUTON PLAY BRILLANT ===== */

/* ===== MENU AVATAR ALLEGE : sans Messagerie ni Beginner Series ===== */
(function () {
var s = document.createElement('style');
s.id = 'se-avatar-menu';
s.textContent = '.dropdown-menu-user > .formation,.dropdown-menu-user > .user-formations,.dropdown-menu-user .user-main-actions{display:none !important}';
document.head.appendChild(s);
})();
/* ===== FIN MENU AVATAR ALLEGE ===== */

/* ===== LIENS ESPACE MEMBRE : tout sur www.smartenglish.fr ===== */
(function () {
var BON = 'www.smartenglish.fr';
var MAUVAIS = ['smart-english.learnybox.com', 'go.smartenglish.fr'];
function corriger() {
if (window.location.host !== BON) return;
Array.prototype.forEach.call(document.querySelectorAll('a[href]'), function (a) {
var u;
try { u = new URL(a.getAttribute('href'), window.location.href); } catch (e) { return; }
if (MAUVAIS.indexOf(u.host) === -1 || u.pathname.indexOf('/formation/') !== 0) return;
u.host = BON;
u.protocol = 'https:';
if (u.pathname === '/formation/home/' && !u.searchParams.get('idformation')) u.searchParams.set('idformation', '84378');
a.setAttribute('href', u.toString());
});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', corriger); else corriger();
setTimeout(corriger, 1500);
})();
/* ===== FIN LIENS ESPACE MEMBRE ===== */

/* ===== DATES COMMENTAIRES MASQUEES ===== */
(function () {
var s = document.createElement('style');
s.id = 'se-comment-dates';
s.textContent = '.comments .comments-content .date{display:none !important}';
document.head.appendChild(s);
})();
/* ===== FIN DATES COMMENTAIRES ===== */

/* ===== RAPPEL MOT DE PASSE - chapitre 2, pour tous les membres ===== */
(function () {
function go() {
if (/[?&]idpage=4720248(&|$)/.test(window.location.search)) {
var PWD_CSS = '#se-pwd-reminder{display:flex;align-items:center;gap:16px;margin:18px 0 40px;padding:18px 20px;background:#fff;border:1.5px solid #ffd9c2;border-radius:16px;box-shadow:0 8px 24px rgba(255,114,31,.10);font-family:Lato,sans-serif}' +
'#se-pwd-reminder .se-pr-ico{flex:none;width:46px;height:46px;border-radius:50%;background:#fff1e8;color:#FF721F;display:flex;align-items:center;justify-content:center;font-size:20px}' +
'#se-pwd-reminder .se-pr-txt{flex:1;min-width:0}' +
'#se-pwd-reminder .se-pr-txt b{display:block;font-size:16px;font-weight:900;color:#1a2433;margin-bottom:2px}' +
'#se-pwd-reminder .se-pr-txt span{font-size:14px;color:#6b5d50;line-height:1.45}' +
'#se-pwd-reminder a.se-pr-btn{flex:none;padding:12px 20px;border-radius:999px;background:#FF721F;color:#fff !important;font-weight:900;font-size:14px;text-decoration:none !important;white-space:nowrap}' +
'#se-pwd-reminder a.se-pr-btn:hover{opacity:.9}' +
'@media (max-width:600px){#se-pwd-reminder{flex-wrap:wrap}#se-pwd-reminder a.se-pr-btn{width:100%;text-align:center}}';
var poserRappel = function () {
if (document.getElementById('se-pwd-reminder')) return true;
var frame = document.querySelector('#formation iframe[src*="scorm"]') || document.querySelector('#formation iframe');
if (!frame) return false;
var cible = frame.closest('[id^="element"]') || frame.closest('.maincontainer') || frame.parentElement;
if (!cible) return false;

if (!document.getElementById('se-pwd-reminder-css')) { var s2 = document.createElement('style'); s2.id = 'se-pwd-reminder-css'; s2.textContent = PWD_CSS; document.head.appendChild(s2); }
var box = document.createElement('div');
box.id = 'se-pwd-reminder';
box.innerHTML = '<div class="se-pr-ico"><i class="fa fa-lock"></i></div>' +
'<div class="se-pr-txt"><b>Pense à choisir ton mot de passe</b><span>Pour retrouver Nicolas quand tu veux, choisis un mot de passe facile à retenir.</span></div>' +
'<a class="se-pr-btn" href="https://www.smartenglish.fr/formation/profil/password/" target="_blank" rel="noopener">Choisir mon mot de passe</a>';
cible.parentNode.insertBefore(box, cible.nextSibling);
return true;
};
if (!poserRappel()) { [300, 1000, 2500].forEach(function (t) { setTimeout(poserRappel, t); }); }
}
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go); else go();
})();
/* ===== FIN RAPPEL MOT DE PASSE ===== */

/* ===== SCORM TAILLE FIXE : la vidéo garde sa taille d'origine (860x516) et est réduite à l'échelle sur mobile ===== */
(function () {
var W = 860, H = 516;
var css = '[id^="scormmodule"].se-scorm-fixed{height:auto !important}' +
'[id^="scormmodule"].se-scorm-fixed iframe{width:' + W + 'px !important;height:' + H + 'px !important;max-width:none !important;transform-origin:0 0 !important}';
var s = document.createElement('style');
s.id = 'se-scorm-fixed-css';
s.textContent = css;
(document.head || document.documentElement).appendChild(s);
function ajuster() {
Array.prototype.forEach.call(document.querySelectorAll('[id^="scormmodule"]'), function (wrap) {
var f = wrap.querySelector('iframe');
if (!f) return;
wrap.classList.add('se-scorm-fixed');
var largeur = wrap.clientWidth || W;
var k = Math.min(1, largeur / W);
f.style.setProperty('transform', 'scale(' + k + ')', 'important');
wrap.style.setProperty('height', Math.round(H * k) + 'px', 'important');
});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ajuster); else ajuster();
window.addEventListener('load', ajuster);
window.addEventListener('resize', ajuster);
window.addEventListener('orientationchange', function () { setTimeout(ajuster, 300); });
[500, 1500].forEach(function (t) { setTimeout(ajuster, t); });
})();
/* ===== FIN SCORM TAILLE FIXE ===== */

/* ===== TELECHARGEMENTS VIDES : masque les blocs « Pas de fichier à télécharger » ===== */
(function () {
function masquer() {
Array.prototype.forEach.call(document.querySelectorAll('.maincontainer.downloads'), function (c) {
var liens = c.querySelectorAll('.download-link');
if (!liens.length) return;
var vides = Array.prototype.every.call(liens, function (l) { return /pas de fichiers? à télécharger/i.test(l.textContent); });
if (!vides) return;
var box = c.closest('[id^="element"]') || c;
box.style.setProperty('display', 'none', 'important');
});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', masquer); else masquer();
window.addEventListener('load', masquer);
})();
/* ===== FIN TELECHARGEMENTS VIDES ===== */

/* ===== LIBELLE PROFIL : « Profil » au lieu de « Modifier mon profil » ===== */
(function () {
function renommer() {
Array.prototype.forEach.call(document.querySelectorAll('.dropdown-menu-user h4, .dropdown-menu-user a, .user-action-content h4'), function (el) {
if (el.children.length === 0 && /^\s*Modifier mon profil\s*$/i.test(el.textContent)) el.textContent = 'Profil';
});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', renommer); else renommer();
window.addEventListener('load', renommer);
})();
/* ===== FIN LIBELLE PROFIL ===== */

/* ===================================================================
NOM DE LA SERIE DANS LE HEADER (a droite du logo)
=================================================================== */
(function () {
function poser() {
var img = document.querySelector("#element30231396 .image img");
if (!img || document.getElementById("se-hd-serie")) return;
var box = img.parentElement;
box.style.position = "relative";
var s = document.createElement("div");
s.id = "se-hd-serie";
s.innerHTML = '<span class="se-hd-sep"></span><span class="se-hd-txt">BEGINNER SERIES</span>';
var st = document.createElement("style");
st.textContent = "#se-hd-serie{position:absolute;left:100%;top:50%;transform:translateY(-50%);display:flex;align-items:center;gap:14px;pointer-events:none;white-space:nowrap}" +
"#se-hd-serie .se-hd-sep{width:1.5px;height:26px;background:rgba(255,255,255,.6)}" +
"#se-hd-serie .se-hd-txt{font-family:Lato,sans-serif;color:#fff;font-weight:700;font-size:12px;letter-spacing:2.5px;opacity:.95}" +
".se-brand .se-series-name{text-transform:uppercase;letter-spacing:1.8px;font-weight:400 !important;font-size:11px}" +
"@media (max-width:600px){#se-hd-serie{gap:10px}#se-hd-serie .se-hd-sep{height:22px}#se-hd-serie .se-hd-txt{font-size:11px;letter-spacing:2px}}";
document.head.appendChild(st);
box.appendChild(s);
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", poser); else poser();
window.addEventListener("load", poser);
})();
(function(){var st=document.createElement("style");st.textContent='a[href*="idpage=5069077"],a[href*="idpage=5069078"]{display:none!important}';(document.head||document.documentElement).appendChild(st);function h(){document.querySelectorAll('a[href*="idpage=5069077"],a[href*="idpage=5069078"]').forEach(function(a){var li=a.closest("li");(li||a).style.setProperty("display","none","important");});}h();if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",h);setTimeout(h,800);})();

/* ===================================================================
HERO ACCUEIL : « Ton aventure commence ici » + prénom du membre
=================================================================== */
(function () {
if (!/\/formation\/home\//.test(window.location.pathname) && !document.body.classList.contains("home")) return;
var prenom = null, essais = 0;
function poser() {
if (!prenom) return;
var sp = document.querySelector(".sen-tt > span");
if (!sp || !/^\s*Ton aventure commence ici\s*$/i.test(sp.textContent)) return;
sp.textContent = "Ton aventure commence ici " + prenom;
}
// l'accueil est redessiné par un autre script après le chargement : on repose le prénom pendant 20 s
function boucle() { poser(); if (++essais < 80) setTimeout(boucle, 250); }
fetch("/formation/profil/", { credentials: "include" })
.then(function (r) { return r.text(); })
.then(function (h) {
var i = new DOMParser().parseFromString(h, "text/html").querySelector('input[name="fname"]');
var p = i && i.value ? i.value.trim().split(/\s+/)[0] : "";
if (!p) return;
prenom = p.charAt(0).toUpperCase() + p.slice(1);
boucle();
})
.catch(function () {});
})();
/*                FIN HERO ACCUEIL PRÉNOM                */

;
/*dynprog*/document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('.sep-done');if(!b)return;var t=document.querySelector('.nav-prog-pct'),w=b.classList.contains('on'),p0=parseInt(t&&t.textContent)||0,li=document.querySelector('#multilevelmenu li.page.active'),m=li&&li.closest('li.module'),N=m?m.querySelectorAll('a.menu-page').length:5;function u(x){var on=x===undefined?b.classList.contains('on'):x;if(on==w)return;w=on;var d=Math.round(p0*N/100)+(on?1:-1);p0=Math.max(0,Math.min(100,Math.round(d*100/N)));var th=document.querySelector('#sep-car a.c.cur .th');if(th){var br=th.querySelector('.br');if(on&&!br){br=document.createElement('span');br.className='br';br.style.width='100%';th.appendChild(br);}if(!on&&br)br.remove();}var s=document.querySelector('#sep-car .hd span');if(s)s.textContent=p0+' %';window.__sp=p0;if(t&&!t.__o){t.__o=1;new MutationObserver(function(){if(window.__sp!=null&&t.textContent!=window.__sp+'%'){t.textContent=window.__sp+'%';var ff=document.querySelector('.nav-prog .se-progress-fill');if(ff)ff.style.width=window.__sp+'%';}}).observe(t,{childList:true,characterData:true,subtree:true});}if(t)t.textContent=p0+'%';var f=document.querySelector('.nav-prog .se-progress-fill');if(f)f.style.width=p0+'%';}u(!w);setTimeout(function(){u()},1800);},true);
;
/*sea ADN*/(function(){function q(s,r){return(r||document).querySelector(s)}
function go(){var hd=q('#sep-head'),car=q('#sep-car'),ab=q('#sep-about'),sq=q('.sequence');if(!hd||!car||!ab||!sq||q('#sea-tabs'))return!!q('#sea-tabs');
var it=[].slice.call(car.querySelectorAll('.tr>a.c'));if(!it.length)return false;var cur=it.findIndex(function(a){return a.classList.contains('cur')});
var com=[].slice.call(document.querySelectorAll('.sequence .box-masonry')).filter(function(b){return /Commentaires/.test((b.querySelector('h4,h3')||{}).textContent||'')})[0];if(com)com.classList.add('sea-com');
function T(a){return a?{h:a.href,m:((q('.m',a)||{}).textContent||'').replace(/\s*\u00b7.*$/,''),t:(q('.t',a)||{}).textContent||'',i:((q('.th',a)||{}).style||{}).backgroundImage||''}:null}
var P=T(it[cur-1]),N=T(it[cur+1]),C=T(it[cur]);
var nav=document.createElement('div');nav.id='sea-nav';
function pn(o,r,l){return '<a class="sea-pn'+(r?' r':'')+(o?'':' off')+'" href="'+(o?o.h:'#')+'"><i>'+(r?'&rsaquo;':'&lsaquo;')+'</i><div><b>'+l+'</b><span>'+(o?o.t:'&nbsp;')+'</span></div></a>'}
nav.innerHTML=pn(P,0,'&Eacute;pisode pr&eacute;c.')+pn(N,1,'&Eacute;pisode suiv.');sq.insertBefore(nav,hd);
var seen=it.filter(function(a){return q('.br',a)}).length,done=it[cur]&&q('.br',it[cur]);
var me=document.createElement('div');me.className='sea-meta';me.innerHTML='<span>&Eacute;pisode '+(cur+1)+' sur '+it.length+'</span><span>Mini-s&eacute;rie gratuite</span>'+(done?'<span class="ok">&#10003; Vu</span>':'');hd.firstElementChild.appendChild(me);
var nc=com?((com.querySelector('h4')||{}).textContent||'').replace(/\D+/g,''):'';
var tb=document.createElement('div');tb.id='sea-tabs';tb.innerHTML='<button class="on" data-p="a">&Agrave; propos</button><button class="m" data-p="e">&Eacute;pisodes</button>'+(com?'<button data-p="c">Commentaires'+(nc?' ('+nc+')':'')+'</button>':'');sq.insertBefore(tb,hd.nextSibling);
var pan={a:ab,e:car,c:com};function sh(k){[].forEach.call(tb.children,function(b){b.classList.toggle('on',b.dataset.p==k)});Object.keys(pan).forEach(function(x){if(pan[x])pan[x].classList.toggle('sea-hide',x!=k&&!(x=='e'&&innerWidth>991))})}
tb.addEventListener('click',function(e){var b=e.target.closest('button');if(b)sh(b.dataset.p)});sh('a');addEventListener('resize',function(){var o=q('#sea-tabs .on');if(o&&o.dataset.p=='e'&&innerWidth>991)sh('a');else if(o)sh(o.dataset.p)});
var nx=N||it.map(T).filter(function(o,i){return i!=cur&&!q('.br',it[i])})[0];if(nx){var na=document.createElement('a');na.className='sea-next';na.href=nx.h;na.innerHTML='<small>&Agrave; SUIVRE</small><span class="im" style="background-image:'+nx.i.replace(/"/g,"'")+'"></span><b>'+nx.m+'</b><span>'+nx.t+'</span>';car.insertBefore(na,q('.tr',car))}
var h2=q('.hd h2',car);if(h2)h2.textContent='Tous les épisodes';
var s2=q('.s2');if(s2){var st=q('.s2-stage',s2),v=q('video',s2);if(st&&!q('.sea-pt',st)){var pt=document.createElement('div');pt.className='sea-pt';pt.innerHTML='<small>Objectif London &middot; '+(C?C.m:'')+'</small><b>'+(C?C.t:'')+'</b>';st.appendChild(pt)}if(v){var u=function(){s2.classList.toggle('sea-on',!v.paused)};v.addEventListener('play',u);v.addEventListener('pause',u);v.addEventListener('ended',u)}}
return true}
var n=0;(function t(){if(!go()&&++n<60)setTimeout(t,250)})()})();

;/* ===== EARLY ACCESS : SCORM episode 5 completed + 9 min mini, ou compte VIP (header M2 + barre mobile en bas) ===== */
(function(){
var URL_EA='https://www.smartenglish.fr/beginner-series-early-access/',VIP=['tgb33@mailo.com'],EP5ID='5013539',EP5='/formation/formation/84378/?idmodule=897263&idpage='+EP5ID,MIN=540;
try{var qs=location.search;if(/[?&]seea=1/.test(qs))sessionStorage.setItem('seea_f','1');if(/[?&]seea=0/.test(qs))sessionStorage.removeItem('seea_f')}catch(e){}
function forced(){try{return sessionStorage.getItem('seea_f')==='1'}catch(e){return false}}
function secs(t){if(!t)return 0;var m=/^P(?:\d+D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?$/.exec(t);if(m)return (+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0);var p=t.split(':');return p.length==3?(+p[0])*3600+(+p[1])*60+parseFloat(p[2]):0}
// nouveau lecteur (plus de SCORM) : l'épisode 5 compte comme terminé quand sa page est marquée « Terminé » dans LearnyBox
function ep5Termine(t){try{var d=new DOMParser().parseFromString(t,'text/html'),b=d.querySelector('.progression-confirm-button.btn-success');return !!(b&&/display:\s*block/.test(b.getAttribute('style')||''))}catch(e){return false}}
document.addEventListener('ended',function(e){if(e.target&&e.target.closest&&e.target.closest('.s2')&&new RegExp('[?&]idpage='+EP5ID+'(&|$)').test(location.search))save(true)},true);
function scormDone(x){function g(k){var q=x.match(new RegExp("cache\\['"+k+"'\\]\\s*=\\s*'([^']*)'"));return q?q[1]:''}
var st=g('cmi.completion_status')||g('cmi.core.lesson_status'),tt=g('cmi.total_time')||g('cmi.core.total_time');return (st==='completed'||st==='passed')&&secs(tt)>=MIN}
var ok=false,em='',HINT='seea_hint';
function hint(v){try{if(v===undefined)return localStorage.getItem(HINT)==='1';if(v)localStorage.setItem(HINT,'1');else localStorage.removeItem(HINT)}catch(e){return false}}
if(hint()){ok=true;try{var s0=document.createElement('style');s0.id='seea-pre';s0.textContent='.sen-hero .sen-hi:not(.seea-h){visibility:hidden!important}body.home #mini,body.home .sen-main>section:has(>.sen-bn){display:none!important}';document.head.appendChild(s0)}catch(e){}}
function save(v){ok=v;hint(v);try{var k='seea_'+em;if(v)localStorage.setItem(k,'1');else sessionStorage.setItem(k,String(Date.now()))}catch(e){}if(v)go()}
function wrapper(u){return fetch(u).then(function(r){return r.text()}).then(function(x){save(scormDone(x))})}
function check(){var k='seea_'+em;try{if(localStorage.getItem(k)==='1'){ok=true;hint(true);go();return}var t=+sessionStorage.getItem(k);if(t&&Date.now()-t<300000)return}catch(e){}
var f=document.querySelector('.formationscorm iframe');
if(new RegExp('[?&]idpage='+EP5ID+'(&|$)').test(location.search)&&ep5Termine(document.documentElement.outerHTML)){save(true);return}
if(f){if(new RegExp('[?&]idpage='+EP5ID+'(&|$)').test(location.search)&&/\/upload\/scorm-/.test(f.src))wrapper(f.src).catch(function(){});return}
fetch(EP5,{credentials:'same-origin'}).then(function(r){return r.text()}).then(function(t){if(ep5Termine(t)){save(true);return}var u=t.match(/https:\/\/[^"' ]*\/upload\/scorm-[^"' ]+\.html/);if(u)return wrapper(u[0])}).catch(function(){})}
var PRE='';function pre(){[].forEach.call(document.querySelectorAll('.seea-pa'),function(s){s.textContent='Poursuis l\u2019aventure'+(PRE?' '+PRE:'')})}
fetch('/formation/profil/',{credentials:'include'}).then(function(r){return r.text()}).then(function(h){var i=new DOMParser().parseFromString(h,'text/html').querySelector('input[name="email"]');em=i&&i.value?i.value.trim().toLowerCase():'';var fn=new DOMParser().parseFromString(h,'text/html').querySelector('input[name="fname"]'),pf=fn&&fn.value?fn.value.trim().split(/\s+/)[0]:'';PRE=pf?pf.charAt(0).toUpperCase()+pf.slice(1):'';pre();if(!em)return;if(VIP.indexOf(em)>-1){ok=true;hint(true);go()}else{var c;try{c=localStorage.getItem('seea_'+em)}catch(e){}if(hint()&&c!=='1'){hint(false);location.reload();return}check()}}).catch(function(){});
function state(){return {done:forced()||ok}}
var LOCK='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 7.5-2"/></svg>',
ARR='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
CHK='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.8"/></svg>';
var BTN='<a class="seea-b" href="'+URL_EA+'">'+LOCK+'<span><b>Débloque la suite</b><small>Saisons 1 à 4 · Early Access</small></span>'+ARR+'</a>';

var CSS='@media(min-width:769px){.se-navbar-inner:has(.nav-serie-bloc.seea-on) .se-nav{left:calc(50% - 60px)!important}.nav-serie-bloc.seea-on>*:not(.seea){display:none!important}.nav-serie-bloc.seea-on{display:flex!important;align-items:center}}@media(max-width:768px){.nav-serie-bloc>.seea{display:none!important}}'+
'.seea{display:flex;align-items:center;gap:14px;margin-left:18px}.seea-t{display:flex;flex-direction:column;gap:2px;color:#fff;font-size:13px;line-height:1.2;font-weight:700;white-space:nowrap}.seea-t b{display:flex;align-items:center;gap:4px;font-weight:800}'+
'.seea-b{display:flex!important;align-items:center;gap:10px;background:#fff;color:#FF721F!important;text-decoration:none!important;border-radius:12px;padding:7px 14px;font-weight:800;line-height:1.15;white-space:nowrap;transition:transform .15s,box-shadow .15s}.seea-b:hover{transform:translateY(-1px);box-shadow:0 6px 16px rgba(122,42,6,.18)}'+
'.seea-b span{display:flex;flex-direction:column}.seea-b b{font-size:15px;font-weight:800}.seea-b small{font-size:11px;color:#9A4A1E;font-weight:700}'+
'#seea-m{display:none}@media(max-width:768px){#seea-m{display:flex;flex-direction:column;gap:10px;position:fixed;left:0;right:0;bottom:0;z-index:9990;background:#fff;border-top:2px solid #FFE1CF;padding:12px 16px calc(14px + env(safe-area-inset-bottom));box-shadow:0 -6px 20px rgba(122,42,6,.08);font-family:inherit}'+
'#seea-m .r{display:flex;justify-content:space-between;font-size:13px;font-weight:700;color:#7A2A06}#seea-m .r b{display:flex;align-items:center;gap:4px;color:#FF721F}#seea-m .k{height:7px;border-radius:7px;background:#FF721F}'+
'#seea-m .seea-b{justify-content:space-between;border:2px solid #FFE1CF}#seea-m .seea-b span{flex:1}body.seea-pad{padding-bottom:210px!important}}'+
'@media(max-width:768px){#seea-m{flex-direction:row!important;align-items:center;gap:12px!important;padding:10px 14px 30px!important;border-top:1px solid #FFE1CF!important;box-shadow:0 -4px 14px rgba(122,42,6,.07)!important}#seea-m .k{display:none}#seea-m .r{flex-direction:column;justify-content:center;gap:2px;font-size:12px;white-space:nowrap}#seea-m .r b{font-size:13px}#seea-m .seea-b{flex:1;min-width:0;padding:8px 12px}#seea-m .seea-b b{font-size:14px}#seea-m .seea-b small{font-size:10.5px}body.seea-pad{padding-bottom:150px!important}}.seea-b b{font-family:\'Bricolage Grotesque\',sans-serif}';
var TRL='https://player.vimeo.com/video/1239784201?background=1&autoplay=1&muted=1&loop=1&autopause=0';
var HCSS='.sen-hero.seea-on video{display:none!important}.sen-hero.seea-on{min-height:0!important;height:auto!important}.seea-h{width:100%}'+
'.seea-hg{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.1fr);grid-template-areas:"k v" "m v" "t v" "p v" "b v";column-gap:48px;align-items:center;padding:24px 0 48px}'+
'.seea-pa{grid-area:k;display:block;color:#fff;font-size:13px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;margin:0 0 12px}.seea-h .m{grid-area:m;margin:0 0 10px}.seea-h h1{grid-area:t;margin:0 0 14px}.seea-h p{grid-area:p;margin:0 0 22px}.seea-h .b{grid-area:b}'+
'.seea-hv{grid-area:v;position:relative;aspect-ratio:16/9;border-radius:18px;overflow:hidden;background:#7A2A06;box-shadow:0 18px 40px rgba(122,42,6,.28);border:3px solid rgba(255,255,255,.85)}'+
'.seea-hv iframe{position:absolute;inset:0;width:100%;height:100%;border:0}'+
'@media(max-width:768px){.seea-hg{grid-template-columns:1fr;grid-template-areas:"k" "m" "t" "v" "p" "b";padding:8px 0 4px}.seea-hv{margin:4px 0 18px;border-radius:14px}.seea-h .b a{width:100%;justify-content:center}}';
var HHTML='<div class="seea-hg"><span class="seea-pa">Poursuis l\u2019aventure</span><div class="m"><b>Beginner Series</b>4 saisons · Early Access</div><h1>Beginner<br>Series</h1>'+
'<p>Bravo, tu as terminé la mini-série !<br>L’aventure de Nicolas à Londres ne fait que commencer : 4 saisons pour passer de tes premiers mots à tes premières conversations en anglais.</p>'+
'<div class="b"><a href="'+URL_EA+'">'+LOCK+' Débloque la suite de l’aventure</a></div>'+
'<div class="seea-hv"><iframe src="'+TRL+'" allow="autoplay; fullscreen; picture-in-picture" title="Bande-annonce Beginner Series"></iframe></div></div>';
var CF='https://da32ev14kd4yl.cloudfront.net/versioned/smart-english/Landing%20Pages/5%20Jours%20Pour%20Pr%C3%A9parer%20ton%20Anglais%20avec%20Nicolas/chrome_';
var EPS=[['5012058','DNzWVnIp3h','Une nouvelle inespérée','Nicolas reçoit un message qui pourrait bien bouleverser sa vie…'],['5013531','Y27695jeCr','Je vais jamais y arriver… !','Nicolas a seulement 4 jours pour se préparer avant de partir pour Londres…'],['5013537','QdaDCVlCMM','Un choix difficile','Nicolas doit se trouver un job à Londres avant de partir…'],['5013538','H3YziivUOb','Une surprise de taille…','Il est temps pour Nicolas de faire ses valises…'],['5013539','bQiwsCgjE6','La descente aux enfers','L’heure est au grand départ mais tout ne se passe pas comme prévu…']];
var MCSS='body.seea-home #mini,body.seea-home .sen-main>section:has(>.sen-bn),body.seea-home #sen-saisons .sen-lk:has(a[href*="idmodule=897263"]){display:none!important}#seea-mini{margin-top:8px}#seea-mini .sen-pg{display:none!important}@media(max-width:768px){body.seea-home .sen-hero .sen-hi.seea-h{padding-top:22px!important}body.seea-home .seea-hg{padding-top:0!important}}';
function mini(){var h='<div class="sen-hd"><div><h2 class="sen-h">La mini-série</h2><p class="sen-sub">Revois les 5 épisodes de l’aventure quand tu veux</p></div><div class="sen-pg"><span>5 / 5 épisodes vus</span><b class="sg"><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i><i class="on"></i></b></div></div><div>';
EPS.forEach(function(e,i){h+='<a class="sen-ep d" href="/formation/formation/84378/?idmodule=897263&idpage='+e[0]+'"><span class="sen-dot">'+(i+1)+'</span><span class="sen-c"><span class="sen-th" style="background-image:url('+CF+e[1]+'.png)"></span><span class="sen-tx"><span class="sen-k">Épisode '+(i+1)+'</span><em>'+e[2]+'</em><span>'+e[3]+'</span></span><span class="sen-st">✓ Vu</span></span></a>'});
var s=document.createElement('section');s.className='sen-box';s.id='seea-mini';s.innerHTML=h+'</div>';return s}
function home(){if(!document.body.classList.contains('home'))return;var hero=document.querySelector('#sed-root .sen-hero'),hi=hero&&hero.querySelector('.sen-hi');if(!hi)return;
if(!document.getElementById('seea-hcss')){var s=document.createElement('style');s.id='seea-hcss';s.textContent=HCSS+MCSS;document.head.appendChild(s)}document.body.classList.add('seea-home');
if(!hi.querySelector('.seea-hg')){hi.className='sen-hi seea-h';hi.innerHTML=HHTML;hero.classList.add('seea-on');pre()}
var mn=document.querySelector('#sed-root .sen-main'),sa=document.getElementById('sen-saisons');if(mn&&sa&&mn.firstElementChild!==sa)mn.insertBefore(sa,mn.firstElementChild);
if(mn){var sm=document.getElementById('seea-mini');if(!sm||sm.parentElement!==mn)mn.appendChild(sm||mini());else if(mn.lastElementChild!==sm)mn.appendChild(sm)}}
var hob=null;function homeWatch(){home();if(hob||!document.body.classList.contains('home'))return;hob=new MutationObserver(function(){hob.disconnect();home();hob.observe(document.body,{childList:true,subtree:true})});hob.observe(document.body,{childList:true,subtree:true});setTimeout(function(){if(hob)hob.disconnect()},30000)}
function go(){if(!state().done)return false;homeWatch();if(!document.getElementById('seea-css')){var st=document.createElement('style');st.id='seea-css';st.textContent=CSS;document.head.appendChild(st)}
var bl=document.querySelector('.nav-serie-bloc');if(bl&&!bl.querySelector('.seea')){var d=document.createElement('div');d.className='seea';d.innerHTML='<div class="seea-t"><span>Mini-série</span><b>'+CHK+'Terminée</b></div>'+BTN;bl.appendChild(d);bl.classList.add('seea-on')}
if(!document.getElementById('seea-m')){var m=document.createElement('div');m.id='seea-m';m.innerHTML='<div class="r"><span>Mini-série</span><b>'+CHK+'Termin\u00e9e</b></div><div class="k"></div>'+BTN;document.body.appendChild(m);document.body.classList.add('seea-pad')}
var tb=document.getElementById('se-tabbar'),mm=document.getElementById('seea-m');if(mm)mm.style.bottom=(tb&&tb.offsetHeight?tb.offsetHeight-2:0)+'px';
return true}
var SCSS='@media(max-width:768px){#seea-m{transform:translateY(calc(100% + 90px));transition:transform .3s ease}#seea-m.seea-vis{transform:none}.nav-serie-bloc.seea-on>*:not(.seea){display:none!important}.nav-serie-bloc.seea-on>.seea{display:flex!important;margin-left:0}.nav-serie-bloc.seea-on .seea-b{display:none!important}}';
function sc(){var m=document.getElementById('seea-m');if(!m)return;if(!document.getElementById('seea-scss')){var s=document.createElement('style');s.id='seea-scss';s.textContent=SCSS;document.head.appendChild(s)}m.classList.toggle('seea-vis',(window.scrollY||document.documentElement.scrollTop||0)>160)}
window.addEventListener('scroll',sc,{passive:true});
document.addEventListener('click',function(e){var a=e.target&&e.target.closest&&e.target.closest('.seea-b,.seea-h .b a');if(!a||!a.href)return;e.stopPropagation();e.preventDefault();if(e.ctrlKey||e.metaKey||e.button===1)window.open(a.href,'_blank');else location.href=a.href},true);
var n=0;(function t(){go();sc();if(++n<20)setTimeout(t,500)})();
})();

;/* ===== TEST : lecteur facon ADN (pause sombre, -10/play/+10 au centre, +10 s, vitesse, volume, survol du temps, clavier) ===== */
(function(){
var I={
fwd:'<svg viewBox="0 0 24 24"><path d="M12 5V2l5 4-5 4V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z"/><text x="12" y="16.2" text-anchor="middle" font-size="7" font-weight="700" font-family="sans-serif">10</text></svg>',
bk:'<svg viewBox="0 0 24 24"><path d="M12 5V2L7 6l5 4V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z"/><text x="12" y="16.2" text-anchor="middle" font-size="7" font-weight="700" font-family="sans-serif">10</text></svg>',
play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>'};
var CSS='.s2-stage::before{content:"";position:absolute;inset:0;z-index:3;pointer-events:none;opacity:0;transition:opacity .25s;background:linear-gradient(rgba(0,0,0,.55),rgba(0,0,0,.15) 30%,rgba(0,0,0,.15) 65%,rgba(0,0,0,.7))}'+
'.s2-stage.sea-p::before,.s2-stage:not(.idle):hover::before{opacity:1}.s2-stage.sea-p .s2-mid{display:none!important}'+
'.s2 .s2-bar{z-index:5;background:none!important}.s2 .sea-pt{z-index:5}'+
'.sea-c{position:absolute;inset:0;z-index:4;display:none;align-items:center;justify-content:center;gap:clamp(18px,7cqw,64px);pointer-events:none}.s2-stage.sea-p .sea-c{display:flex}'+
'.sea-c button{pointer-events:auto;border:0;cursor:pointer;display:flex;align-items:center;justify-content:center;border-radius:50%;color:#fff;transition:transform .15s,background .15s}'+
'.sea-c .c-s{width:clamp(40px,8cqw,58px);height:clamp(40px,8cqw,58px);background:rgba(0,0,0,.35)}.sea-c .c-s:hover{background:rgba(0,0,0,.55);transform:scale(1.06)}.sea-c .c-s svg{width:62%;height:62%;fill:#fff}'+
'.sea-c .c-p{width:clamp(56px,13cqw,88px);height:clamp(56px,13cqw,88px);background:#FF721F;box-shadow:0 8px 30px rgba(255,114,31,.45)}.sea-c .c-p:hover{transform:scale(1.07)}.sea-c .c-p svg{width:46%;height:46%;fill:#fff;margin-left:6%}'+
'.s2 .s2-bar .b-play{order:1}.s2 .s2-bar .b-back{order:2}.s2 .s2-bar .b-fwd{order:3}.s2 .s2-bar .sea-vw{order:4}.s2 .s2-bar .s2-time{order:5}.s2 .s2-bar .s2-chap{order:6}.s2 .s2-bar .b-spd{order:7}.s2 .s2-bar .b-fs{order:8}'+
'.s2 .s2-bar .b-fwd svg,.s2 .s2-bar .b-back svg{fill:#fff}.s2 .s2-bar .b-fwd svg text,.s2 .s2-bar .b-back svg text{fill:#fff}'+
'.sea-vw{display:flex;align-items:center}.sea-vr{width:0;opacity:0;transition:width .2s,opacity .2s;accent-color:#FF721F;cursor:pointer;margin:0}.sea-vw:hover .sea-vr{width:72px;opacity:1;margin:0 6px 0 2px}.s2 .sea-vw .sea-vr{width:0!important;min-width:0!important;padding:0!important;border:0!important}.s2 .sea-vw:hover .sea-vr{width:72px!important}'+
'.s2 .s2-bar .b-spd{font:700 13px/1 inherit;color:#fff;min-width:44px;height:34px;padding:0 8px;border-radius:8px}'+
'.sea-tip{position:absolute;bottom:14px;transform:translateX(-50%);background:rgba(0,0,0,.85);color:#fff;font:600 12px/1 sans-serif;padding:5px 7px;border-radius:6px;pointer-events:none;opacity:0;transition:opacity .12s;white-space:nowrap}.s2-track:hover .sea-tip{opacity:1}'+
'@media(max-width:768px){.sea-vr,.s2 .s2-bar .b-fwd,.s2 .s2-bar .b-back{display:none!important}}';
function fmt(s){s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
function setup(p){if(p.dataset.seaPl)return;var st=p.querySelector('.s2-stage'),v=p.querySelector('.s2-v'),bar=p.querySelector('.s2-bar');if(!st||!v||!bar)return;p.dataset.seaPl='1';
var bp=bar.querySelector('.b-play'),bb=bar.querySelector('.b-back'),bv=bar.querySelector('.b-vol'),tr=bar.querySelector('.s2-track');
function skip(d){var t=v.currentTime+d;if(d<0&&bb){if(d===-10){bb.click();return}}v.currentTime=Math.max(0,Math.min((v.duration||t)-0.3,t))}
var f=document.createElement('button');f.className='b-fwd';f.setAttribute('aria-label','Avancer de 10 s');f.innerHTML=I.fwd;f.onclick=function(e){e.stopPropagation();skip(10)};if(bb)bb.after(f);else bar.appendChild(f);
if(bv){var w=document.createElement('div');w.className='sea-vw';bv.before(w);w.appendChild(bv);var r=document.createElement('input');r.type='range';r.min=0;r.max=1;r.step=0.05;r.value=v.muted?0:v.volume;r.className='sea-vr';r.setAttribute('aria-label','Volume');
r.oninput=function(){v.volume=+r.value;v.muted=+r.value===0};v.addEventListener('volumechange',function(){r.value=v.muted?0:v.volume});w.appendChild(r)}
var SP=[1,1.25,1.5,0.75],si=0,sp=document.createElement('button');sp.className='b-spd';sp.setAttribute('aria-label','Vitesse de lecture');sp.textContent='1x';sp.onclick=function(e){e.stopPropagation();si=(si+1)%SP.length;v.playbackRate=SP[si];sp.textContent=(SP[si]+'x').replace('.',',')};bar.appendChild(sp);
if(tr){var tip=document.createElement('div');tip.className='sea-tip';tr.appendChild(tip);tr.addEventListener('mousemove',function(e){var b=tr.getBoundingClientRect(),x=Math.max(0,Math.min(b.width,e.clientX-b.left));tip.style.left=x+'px';tip.textContent=fmt((v.duration||0)*x/b.width)})}
var c=document.createElement('div');c.className='sea-c';c.innerHTML='<button class="c-s c-b" aria-label="Reculer de 10 s">'+I.bk+'</button><button class="c-p" aria-label="Lecture">'+I.play+'</button><button class="c-s c-f" aria-label="Avancer de 10 s">'+I.fwd+'</button>';
c.querySelector('.c-b').onclick=function(e){e.stopPropagation();skip(-10)};c.querySelector('.c-f').onclick=function(e){e.stopPropagation();skip(10)};c.querySelector('.c-p').onclick=function(e){e.stopPropagation();if(bp)bp.click();else v.play()};
var bar0=st.querySelector('.s2-bar');st.insertBefore(c,bar0);
function upd(){var started=v.currentTime>0.05||v.played.length>0;var ovOn=st.querySelector('.s2-ov.on,.s2-cross.on,.s2-end.on');st.classList.toggle('sea-p',v.paused&&started&&!ovOn&&!v.ended)}
['play','pause','playing','seeked','ended','loadeddata'].forEach(function(ev){v.addEventListener(ev,upd)});setInterval(upd,700);upd()}
function key(e){var t=e.target;if(t&&(/INPUT|TEXTAREA|SELECT/.test(t.tagName)||t.isContentEditable))return;var p=document.querySelector('.s2[data-sea-pl]');if(!p)return;var st=p.querySelector('.s2-stage');if(st.querySelector('.s2-ov.on'))return;var r=st.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;
var v=p.querySelector('.s2-v'),q=function(s){return p.querySelector(s)},k=e.key;
if(k===' '||k==='k'||k==='K'){e.preventDefault();(q('.b-play')||{click:function(){v.paused?v.play():v.pause()}}).click()}
else if(k==='ArrowRight'){e.preventDefault();q('.b-fwd')&&q('.b-fwd').click()}
else if(k==='ArrowLeft'){e.preventDefault();q('.b-back')&&q('.b-back').click()}
else if(k==='f'||k==='F'){q('.b-fs')&&q('.b-fs').click()}
else if(k==='m'||k==='M'){q('.b-vol')&&q('.b-vol').click()}}
function go(){if(!document.querySelector('.s2'))return false;if(!document.getElementById('sea-pl-css')){var s=document.createElement('style');s.id='sea-pl-css';s.textContent=CSS;document.head.appendChild(s);document.addEventListener('keydown',key)}
[].forEach.call(document.querySelectorAll('.s2'),setup);return true}
var n=0;(function t(){go();if(++n<30)setTimeout(t,500)})();
})();

;/* ===== TEST : page episode facon ADN v4 (bande cinema sombre, lecteur pleine hauteur, vignettes episodes dans la bande, descriptif dans la carte) ===== */
(function(){
function unmejs(){[].forEach.call(document.querySelectorAll('.s2-stage .mejs__container'),function(c){var st=c.closest('.s2-stage'),v=c.querySelector('video');if(v&&st){st.insertBefore(v,st.firstChild);v.removeAttribute('id');v.controls=false;['controls','style','width','height'].forEach(function(a){v.removeAttribute(a)});try{for(var k in window.mejs.players)if(mejs.players[k].node===v)delete mejs.players[k]}catch(e){}}c.remove()});[].forEach.call(document.querySelectorAll('.s2-stage>.mejs__offscreen'),function(e){e.remove()})}
if(!document.getElementById('sea-mejs')){var ms0=document.createElement('style');ms0.id='sea-mejs';ms0.textContent='.s2-stage .mejs__container{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;min-width:0!important;background:none!important}.s2-stage .mejs__inner,.s2-stage .mejs__mediaelement{position:absolute!important;inset:0!important;width:100%!important;height:100%!important}.s2-stage .mejs__container video{width:100%!important;height:100%!important;object-fit:contain}.s2-stage .mejs__controls,.s2-stage .mejs__layers,.s2-stage .mejs__overlay,.s2-stage .mejs__offscreen,.s2-stage .mejs__overlay-button{display:none!important}.s2-stage button *,.s2-stage .s2-big *{pointer-events:none!important}';(document.head||document.documentElement).appendChild(ms0)}
if(!document.getElementById('sea-load')){var ld=document.createElement('style');ld.id='sea-load';ld.textContent='html:not(.sea-ready) body:has(.formationscorm) #formation,html:not(.sea-ready) body:has(.sequence .s2) #formation{opacity:0!important}html:not(.sea-ready) body:has(.formationscorm),html:not(.sea-ready) body:has(.sequence .s2){background:#140a05!important}html.sea-ready body #formation{opacity:1;transition:opacity .2s ease}';(document.head||document.documentElement).appendChild(ld);setTimeout(function(){document.documentElement.classList.add('sea-ready')},3000);var nonEp=function(){setTimeout(function(){if(!document.querySelector('.sequence .s2,[id^="sei2-"]'))document.documentElement.classList.add('sea-ready')},200)};if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',nonEp);else nonEp()}
unmejs();if(window.MutationObserver)new MutationObserver(function(ms){for(var i=0;i<ms.length;i++)for(var j=0;j<ms[i].addedNodes.length;j++){var n=ms[i].addedNodes[j];if(n.nodeType===1&&(n.classList.contains('mejs__container')||n.classList.contains('mejs__offscreen'))){unmejs();return}}}).observe(document.documentElement,{childList:true,subtree:true});
var CSS='body:has(#sep-head) #formation{overflow:visible!important}body:has(#sep-head) [class*=col-]:has(> .sequence){width:100%!important;max-width:100%!important;flex:0 0 100%!important}body:has(#sep-head) .sequence{grid-template-columns:minmax(0,1fr)!important;column-gap:0!important}'+
'body:has(#sep-head) .sequence .s2{position:relative;z-index:2;max-width:none!important;width:100%;margin:0!important;justify-self:start}'+
'body:has(#sep-head) .sequence .s2 .s2-stage{box-shadow:none!important}'+
'#sea-cine{position:absolute;left:0;width:100%;z-index:1;pointer-events:none;overflow:hidden;background:#140a05}'+
'#sea-cine i{position:absolute;inset:-40px;background:center/cover no-repeat;filter:blur(28px) saturate(1.15);opacity:.55;transform:scale(1.1)}'+
'#sea-cine b{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 40%,rgba(20,10,5,.15),rgba(20,10,5,.85) 75%),linear-gradient(rgba(20,10,5,0) 70%,rgba(20,10,5,.9))}'+
'#sea-nav,#sea-tabs{display:none!important}'+
'.sea-desc{display:none!important}#sep-about>p.sea-dup{display:none!important}'+
'#sea-info{grid-column:1;grid-row:2;position:relative;z-index:2;margin:30px 0 0;max-width:860px}#sea-info small{display:block;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#FFB48A;margin:0 0 6px}#sea-info h3{font-size:30px!important;font-weight:800!important;line-height:1.15!important;color:#fff!important;margin:0 0 10px!important}#sea-info p{font-size:16px;line-height:1.6;color:rgba(255,255,255,.82);margin:0!important}@media(max-width:991px){#sea-info{margin:18px 0 0!important}#sea-info h3{font-size:22px!important}#sea-info p{font-size:14px}}'+
'#sep-head{display:none!important}'+
'#sep-head{grid-row:4;margin:64px 0 0!important;padding:20px 24px!important;background:#fff;border:1px solid #FFE1CF;border-radius:16px;box-shadow:0 8px 26px rgba(122,42,6,.06)}'+
'body:has(#sep-head) #sep-about{grid-row:5!important;margin:28px 0 0!important;box-sizing:border-box!important;min-width:0!important;max-width:100%!important;width:auto!important}'+
'body:has(#sep-head) #sep-car{grid-column:1!important;grid-row:3!important;position:relative!important;z-index:2;padding:0!important;border:0!important;box-shadow:none!important;background:none!important;margin:26px 0 0!important}'+
'body:has(#sep-head) .sequence .sea-com{grid-row:7!important;margin-top:36px!important}'+
'#sep-car.sea-hide,#sep-about.sea-hide,.sea-com.sea-hide{display:block!important}'+
'#sep-car .hd,#sep-car .sea-next{display:none!important}'+
'#sep-car .sea-h2{font-size:20px!important;font-weight:800!important;color:#fff!important;margin:0 0 14px!important}'+
'#sep-car .tr{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr));gap:22px 18px!important;overflow:visible!important;transform:none!important;width:auto!important}'+
'#sep-car .tr>a.c{display:block!important;padding:0!important;background:none!important;box-shadow:none!important;border-radius:0!important}'+
'#sep-car .tr>a.c .th{display:block;position:relative;width:100%!important;height:auto!important;aspect-ratio:16/9;border-radius:12px!important;margin:0 0 9px!important;overflow:hidden;transition:transform .2s,box-shadow .2s}'+
'#sep-car .tr>a.c:hover .th{transform:translateY(-2px)}'+
'#sep-car .tr>a.c.cur .th{box-shadow:0 0 0 3px #FF721F}'+
'#sep-car .tr>a.c.cur .th::after{content:"";position:absolute;inset:0;background:rgba(122,42,6,.45) url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 24 24%27%3E%3Cpath d=%27M8 5v14l11-7z%27 fill=%27%23fff%27/%3E%3C/svg%3E") center/38px no-repeat}'+
'#sep-car .tr>a.c .m{font-size:12px!important;font-weight:800!important;color:#FFB48A!important;margin:0 0 2px!important}'+
'#sep-car .tr>a.c .t{font-size:15px!important;font-weight:800!important;line-height:1.3!important;color:#fff!important}'+
'body:has(#sep-head) .s2-stage>#sep-car{position:absolute!important;left:0;right:0;bottom:0;margin:0!important;z-index:9;padding:90px 48px 86px!important;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.78) 60%)!important;pointer-events:none;transition:opacity .35s}'+
'.s2-stage>#sep-car .sea-h2,.s2-stage>#sep-car .tr{pointer-events:auto;max-width:1100px}.s2-stage>#sep-car .tr{gap:14px!important}.s2-stage>#sep-car .tr>a.c .t{font-size:14px!important}'+
'.s2-stage:has(.s2-layer.on,.s2-ov.on,.s2-end.on)>#sep-car{opacity:0!important;pointer-events:none!important}.s2-stage:has(.s2-layer.on,.s2-ov.on,.s2-end.on)>#sep-car *{pointer-events:none!important}'+
'#sea-next{position:absolute;right:32px;bottom:88px;z-index:12;display:flex;gap:16px;align-items:center;width:480px;max-width:calc(100% - 24px);box-sizing:border-box;padding:14px;border-radius:14px;background:rgba(20,10,5,.92);color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.5);text-align:left}'+
'#sea-next .nx-th{flex:0 0 170px;aspect-ratio:16/9;border-radius:8px;background:center/cover no-repeat #333}#sea-next .nx-tx{flex:1;min-width:0}#sea-next small{display:block;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#FFB48A}#sea-next b{display:block;font-size:16px;line-height:1.3;margin:3px 0 4px;color:#fff}'+
'#sea-next .nx-c{display:block;font-size:13px;opacity:.8}#sea-next .nx-bar{height:4px;border-radius:4px;background:rgba(255,255,255,.2);margin:8px 0 10px;overflow:hidden}#sea-next .nx-bar u{display:block;height:100%;width:0;background:#FF721F;transition:width 5s linear}'+
'#sea-next .nx-bt{display:flex;gap:8px;flex-wrap:wrap}#sea-next button{border:0;border-radius:8px;padding:8px 12px;font:700 13px/1 inherit;cursor:pointer}#sea-next .nx-go{background:#FF721F;color:#fff}#sea-next .nx-x{background:rgba(255,255,255,.12);color:#fff}'+
'#sea-rate{position:absolute;right:32px;bottom:88px;z-index:12;width:400px;max-width:calc(100% - 24px);box-sizing:border-box;padding:16px 18px;border-radius:14px;background:rgba(20,10,5,.92);color:#fff;box-shadow:0 18px 50px rgba(0,0,0,.5);text-align:left}#sea-rate small{display:block;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#FFB48A}#sea-rate b{display:block;font-size:17px;line-height:1.3;margin:3px 0 8px;color:#fff}'+
'#sea-rate .rt-st{display:flex;gap:4px;margin:0 0 10px}#sea-rate .rt-st button{background:none;border:0;padding:0 2px;font-size:30px;line-height:1;color:rgba(255,255,255,.28);cursor:pointer;transition:color .12s,transform .12s}#sea-rate .rt-st button.on{color:#FFB800}#sea-rate .rt-st button:hover{transform:scale(1.12)}'+
'#sea-rate textarea{display:block;width:100%;box-sizing:border-box;border:1px solid rgba(255,255,255,.2);border-radius:8px;background:rgba(255,255,255,.08);color:#fff;font:14px/1.4 inherit;padding:8px 10px;resize:vertical;margin:0 0 10px}#sea-rate textarea::placeholder{color:rgba(255,255,255,.5)}'+
'#sea-rate .rt-bt{display:flex;gap:8px}#sea-rate .rt-bt button{border:0;border-radius:8px;padding:8px 14px;font:700 13px/1 inherit;cursor:pointer}#sea-rate .rt-go{background:#FF721F;color:#fff}#sea-rate .rt-go:disabled{opacity:.45;cursor:default}#sea-rate .rt-x{background:rgba(255,255,255,.12);color:#fff}#sea-rate .rt-bar{height:3px;border-radius:3px;background:rgba(255,255,255,.15);margin:0 0 10px;overflow:hidden}#sea-rate .rt-bar u{display:block;height:100%;width:0;background:rgba(255,255,255,.5);transition:width 12s linear}'+
'@media(max-width:991px){#sea-next,#sea-rate{right:12px;bottom:56px;padding:10px}#sea-next .nx-th{display:none}#sea-rate .rt-st button{font-size:26px}}'+
'body:has(#sep-head) .s2-stage>#sea-info{position:absolute!important;left:0;top:0;right:0;margin:0!important;max-width:none!important;z-index:9;padding:40px 48px 140px!important;box-sizing:border-box;background:linear-gradient(rgba(0,0,0,.72),rgba(0,0,0,0))!important;pointer-events:none;transition:opacity .35s;text-shadow:0 2px 12px rgba(0,0,0,.45)}.s2-stage>#sea-info>*{max-width:640px}'+
'.s2-stage.sea-run>#sea-info,.s2-stage:has(.s2-layer.on,.s2-ov.on,.s2-end.on)>#sea-info{opacity:0!important}.s2-stage:not(.sea-run):has(>#sea-info) .sea-pt{opacity:0!important}'+
'.s2-stage:has(>.s2-start)>#sep-car{opacity:0!important;pointer-events:none!important}.s2-stage:has(>.s2-start)>#sep-car *{pointer-events:none!important}'+
'#sea-learn{display:none}body:has(#sep-head) .s2-stage>#sea-learn{display:block;position:absolute;left:0;right:0;bottom:0;z-index:9;padding:120px 48px 56px;box-sizing:border-box;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.72));pointer-events:none;transition:opacity .35s;text-shadow:0 2px 10px rgba(0,0,0,.5)}'+
'#sea-learn small{display:block;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#FFB48A;margin:0 0 10px}#sea-learn .it{display:flex;gap:12px;margin:0 0 12px;max-width:620px}#sea-learn .it i{flex:0 0 24px;height:24px;border-radius:50%;background:#FF721F;display:flex;align-items:center;justify-content:center}#sea-learn .it i svg{width:14px;height:14px}#sea-learn b{display:block;font-size:16px;color:#fff;margin:1px 0 2px}#sea-learn span{font-size:14px;line-height:1.45;color:rgba(255,255,255,.85)}'+
'.s2-stage:not(:has(>.s2-start))>#sea-learn,.s2-stage:has(.s2-layer.on,.s2-ov.on,.s2-end.on)>#sea-learn{opacity:0!important}body:has(.s2-stage>#sea-learn) #sep-about{display:none!important}'+
'body:has(#sep-head){background:#140a05!important}body:has(#sep-head) .container:has(#formation),body:has(#sep-head) #formation{background:transparent!important}body:has(#sep-head)::before{display:none!important}body:has(#sep-head) .sea-com{color:rgba(255,255,255,.85)!important}body:has(#sep-head) .sea-com h2,body:has(#sep-head) .sea-com h3,body:has(#sep-head) .sea-com h4{color:#fff!important}body:has(#sep-head) .sea-com *:not(.btn):not(button){color:rgba(255,255,255,.85)!important}'+
'body:has(#sep-head) .sea-com .media{background:rgba(255,255,255,.05)!important;border-color:rgba(255,255,255,.1)!important}body:has(#sep-head) .sea-com textarea{background:rgba(255,255,255,.06)!important;color:#fff!important;border-color:rgba(255,255,255,.15)!important}body:has(#sep-head) .sea-com textarea::placeholder{color:rgba(255,255,255,.45)!important}body:has(#sep-head) .sea-com hr,body:has(#sep-head) .sea-com [class*=sep]{border-color:rgba(255,255,255,.1)!important}'+
'body:has(#sep-head) footer a,body:has(#sep-head) footer,body:has(#sep-head) [class*=footer] a,body:has(#sep-head) [class*=copyright]{color:rgba(255,255,255,.5)!important}'+
'#sep-car .tr>a.c.sea-vu:not(.cur) .th::before{content:"\u2713 Vu";position:absolute;left:8px;top:8px;z-index:2;font:800 11px/1 inherit;padding:5px 9px;border-radius:99px;background:rgba(0,0,0,.6);color:#fff}#sep-car .tr>a.c.sea-vu:not(.cur) .th::before{content:"\u2713 Vu";background:#22A45D}'+
'#sep-car .tr>a.c.sea-vu:not(.cur) .th::after{content:"";position:absolute;inset:0;background:rgba(20,10,5,.5)}#sep-car .tr>a.c.sea-vu:not(.cur) .t{opacity:.7}'+
'#sep-car .tr>a.c:not(.cur) .th::after{display:none!important}'+
'.sea-arw{position:absolute;top:50%;transform:translateY(-50%);z-index:12;width:54px;height:54px;border-radius:50%;background:rgba(255,255,255,.08);display:flex;align-items:center;justify-content:center;transition:background .2s,transform .2s;text-decoration:none!important}.sea-arw svg{width:32px;height:32px;fill:#fff}.sea-arw:hover{background:#FF721F;transform:translateY(-50%) scale(1.06)}.sea-arw.prev{left:-80px}.sea-arw.next{right:-80px}'+
'.sea-arw span{position:absolute;top:calc(100% + 10px);white-space:nowrap;font-size:12px;font-weight:700;color:#fff;background:rgba(20,10,5,.92);padding:6px 9px;border-radius:6px;opacity:0;pointer-events:none;transition:opacity .15s}.sea-arw.prev span{left:0}.sea-arw.next span{right:0}.sea-arw:hover span{opacity:1}'+
'.s2.sea-arw-in .sea-arw{z-index:11;background:rgba(0,0,0,.35)}.s2.sea-arw-in .sea-arw.prev{left:14px}.s2.sea-arw-in .sea-arw.next{right:14px}@media(max-width:991px){.sea-arw{display:none!important}}'+
'body:has(#sep-head) .s2-stage:not(:has(>.s2-start)) .s2-bar{z-index:10!important}.s2-stage.sea-run>#sep-car{opacity:0;pointer-events:none}.s2-stage.sea-run>#sep-car *{pointer-events:none!important}'+
'@media(max-width:991px){#sep-car .tr{display:flex!important;flex-direction:row!important;gap:12px!important;overflow-x:auto!important;scroll-snap-type:x mandatory;padding-bottom:4px!important;scrollbar-width:none}#sep-car .tr::-webkit-scrollbar{display:none}#sep-car .tr>a.c{flex:0 0 62%!important;scroll-snap-align:start}body:has(#sep-head) .sequence .s2{margin-top:0!important}#sep-car{margin-top:18px!important}#sep-head{margin-top:32px!important;padding:16px!important}.sea-desc{font-size:14px}}';
function q(s,r){return(r||document).querySelector(s)}
var band=null;
function place(){var s2=q('.sequence .s2'),car=q('#sep-car'),inf=q('#sea-info');if(!s2||!band)return;var y=scrollY||document.documentElement.scrollTop||0,vw=document.documentElement.clientWidth,st=q('.s2-stage',s2),mob=vw<992&&!(st&&st.matches('.fs,.pfs'));
var lrn=q('#sea-learn');[car,inf,lrn].forEach(function(e){if(e&&st){if(!mob&&e.parentNode!==st)st.appendChild(e);else if(mob&&e.parentNode===st){var sq0=q('.sequence');if(sq0)sq0.appendChild(e)}}});
var h=q('.line:has(.se-navbar-inner)'),hb=h?h.getBoundingClientRect().bottom+y:0;
var sq=q('.sequence'),pl=sq?sq.getBoundingClientRect().left:0,t0=s2.getBoundingClientRect().top+y,hh=h?h.getBoundingClientRect().height:0,w=mob?vw:Math.min(vw,Math.max(480,Math.round((innerHeight-hh-Math.max(0,t0-hb)-130)*16/9)));
s2.style.setProperty('width',w+'px','important');s2.classList.toggle('sea-arw-in',(vw-w)/2<96);s2.style.setProperty('margin-left',Math.round((vw-w)/2-pl)+'px','important');
var r=s2.getBoundingClientRect(),top=hb>0?hb:Math.max(0,r.top+y-16),cb=r.bottom+y;[inf&&inf.parentNode!==st?inf:null,car&&car.parentNode!==st?car:null].forEach(function(e){if(e){var b=e.getBoundingClientRect().bottom+y;if(b>cb)cb=b}});var pad=mob?22:40;
band.style.top=top+'px';band.style.height=(cb+pad-top)+'px'}
function run(){var st=q('.sequence .s2 .s2-stage'),v=q('.sequence .s2 video');if(!st||!v||v.dataset.seaRun)return;v.dataset.seaRun='1';var u=function(){st.classList.toggle('sea-run',!v.paused&&!v.ended)};['play','playing','pause','ended','emptied'].forEach(function(e){v.addEventListener(e,u)});u()}
function desc(){var hd=q('#sep-head'),p=q('#sep-about>p'),car=q('#sep-car');if(!hd||!p||!car||q('#sea-info'))return;var d=document.createElement('p');d.className='sea-desc';d.textContent=p.textContent;hd.appendChild(d);p.classList.add('sea-dup');
var c=q('#sep-car .tr>a.c.cur'),m=c&&q('.m',c),t=c&&q('.t',c),num=m?(m.textContent.match(/[ÉE]pisode\s*\d+/i)||[''])[0]:'',f=document.createElement('div');f.id='sea-info';f.innerHTML='<small></small><h3></h3><p></p>';f.children[0].textContent=num;f.children[1].textContent=t?t.textContent.trim():'';f.children[2].textContent=p.textContent.trim();(q('.sequence')||car.parentNode).appendChild(f);
var its=[].map.call(document.querySelectorAll('#sep-about .li'),function(li){var b=li.querySelector('b'),sp=li.querySelector('span'),tt=b?b.textContent.trim():'';return {t:tt,d:sp?sp.textContent.replace(tt,'').trim():''}}).filter(function(x){return x.t||x.d});
if(its.length&&!q('#sea-learn')){var lw=document.createElement('div');lw.id='sea-learn';lw.innerHTML='<small>Ce que tu vas apprendre</small>';its.forEach(function(x){var it=document.createElement('div');it.className='it';it.innerHTML='<i><svg viewBox="0 0 24 24"><path d="M9 16.2l-3.5-3.5L4 14.2l5 5 11-11-1.5-1.5z" fill="#fff"/></svg></i><div><b></b><span></span></div>';it.querySelector('b').textContent=x.t;it.querySelector('span').textContent=x.d;lw.appendChild(it)});(q('.sequence')||car.parentNode).appendChild(lw)}}
function nextEp(){var a=q('#sep-car .tr>a.c.cur'),n=a&&a.nextElementSibling;while(n&&!(n.matches&&n.matches('a.c')))n=n.nextElementSibling;return n}
function prevEp(){var a=q('#sep-car .tr>a.c.cur'),n=a&&a.previousElementSibling;while(n&&!(n.matches&&n.matches('a.c')))n=n.previousElementSibling;return n}
function vus(){[].forEach.call(document.querySelectorAll('#sep-car .tr>a.c'),function(a){a.classList.toggle('sea-vu',!!q('.br',a))})}
function arrows(){vus();var s2=q('.sequence .s2');if(!s2||q('.sea-arw',s2))return;[['prev',prevEp()],['next',nextEp()]].forEach(function(p){var a=p[1];if(!a)return;var e=document.createElement('a');e.className='sea-arw '+p[0];e.href=a.getAttribute('href');var t=q('.t',a),m=q('.m',a),num=m?(m.textContent.match(/[ÉE]pisode\s*\d+/i)||[''])[0]:'';e.setAttribute('aria-label',p[0]==='prev'?'Épisode précédent':'Épisode suivant');e.innerHTML='<svg viewBox="0 0 24 24"><path d="'+(p[0]==='prev'?'M15.4 7.4L14 6l-6 6 6 6 1.4-1.4L10.8 12z':'M8.6 16.6L10 18l6-6-6-6-1.4 1.4 4.6 4.6z')+'"/></svg><span></span>';e.querySelector('span').textContent=num+(t?' · '+t.textContent.trim():'');e.addEventListener('click',function(ev){ev.stopPropagation()});s2.appendChild(e)})}
function autoNext(){var st=q('.sequence .s2 .s2-stage'),end=st&&q('.s2-end',st),v=st&&q('video',st);if(!st||!end||st.dataset.seaNx)return;st.dataset.seaNx='1';var box=null,tm=null;
var rid=null;function stop(){clearTimeout(rid);if(tm){clearInterval(tm);tm=null}if(box){box.remove();box=null}if(rb){rb.remove();rb=null}}
var rb=null;function cfg(){var r=q('[id^="sei2-"]'),k=r&&r.id.slice(5);return (k&&window.__SEI2__&&window.__SEI2__[k])||null}
function rkey(){var c=cfg();return 'sea-rated-'+((c&&c.id)||location.search)}
function sendAvis(row){var c=cfg();if(!c||!c.endpoint)return;var l={};try{l=c.learner?c.learner():{}}catch(e){}var sid='';try{sid=sessionStorage.getItem('sea-sid')||Math.random().toString(36).slice(2,10);sessionStorage.setItem('sea-sid',sid)}catch(e){}
var d=Object.assign({date:new Date().toISOString(),session:sid,video:c.titre,video_id:c.id,eleve:l.nom||'',email:l.email||'',page:location.pathname+location.search,juste:'',premier_essai:''},row),body=JSON.stringify(d);
try{if(navigator.sendBeacon&&navigator.sendBeacon(c.endpoint,new Blob([body],{type:'text/plain;charset=utf-8'})))return}catch(e){}try{fetch(c.endpoint,{method:'POST',mode:'no-cors',headers:{'Content-Type':'text/plain;charset=utf-8'},body:body})}catch(e){}}
function rated(){try{return !!localStorage.getItem(rkey())}catch(e){return false}}
function rate(){if(rb)return;show();if(rated())return;var n=0;rb=document.createElement('div');rb.id='sea-rate';
rb.innerHTML='<small>Ton avis</small><b>Qu’as-tu pensé de cet épisode ?</b><div class="rt-st">'+[1,2,3,4,5].map(function(i){return '<button type="button" data-n="'+i+'" aria-label="'+i+' étoile'+(i>1?'s':'')+'">★</button>'}).join('')+'</div><textarea placeholder="Un commentaire ? (facultatif)" rows="2"></textarea><div class="rt-bt"><button class="rt-go" type="button" disabled>Envoyer</button><button class="rt-x" type="button">Passer</button></div>';
rb.addEventListener('click',function(e){e.stopPropagation()});rb.addEventListener('keydown',function(e){e.stopPropagation()});
var bs=rb.querySelectorAll('.rt-st button'),go=q('.rt-go',rb),ta=q('textarea',rb),held=false;
function paint(k){[].forEach.call(bs,function(b,i){b.classList.toggle('on',i<k)})}
function pos(){if(rb)rb.style.bottom=box?(Math.round(box.getBoundingClientRect().height)+100)+'px':''}
function restart(){if(rb){rb.remove();rb=null}if(held){if(box){box.remove();box=null}show()}}
var hold=function(){if(held)return;held=true;if(tm){clearInterval(tm);tm=null}if(box){var c=q('.nx-c',box),u=q('.nx-bar u',box);if(c)c.textContent='En pause pendant ton avis';if(u){var w=getComputedStyle(u).width;u.style.transition='none';u.style.width=w}}};
rb.addEventListener('pointerdown',hold);rb.addEventListener('input',hold);rb.addEventListener('focusin',hold);
[].forEach.call(bs,function(b){b.onmouseenter=function(){paint(+b.dataset.n)};b.onmouseleave=function(){paint(n)};b.onclick=function(){n=+b.dataset.n;paint(n);go.disabled=false}});
go.onclick=function(){if(!n)return;sendAvis({interactivite:'avis',type:'note',question:'Note de l’épisode (sur 5)',reponse:n});var txt=(ta.value||'').trim();if(txt)sendAvis({interactivite:'avis',type:'commentaire',question:'Commentaire sur l’épisode',reponse:txt.slice(0,2000)});
try{localStorage.setItem(rkey(),String(n))}catch(e){}rb.innerHTML='<b>Merci pour ton avis !</b>';setTimeout(restart,1200)};
q('.rt-x',rb).onclick=restart;st.appendChild(rb);pos()}
function show(){if(box)return;var n=nextEp();if(!n)return;var href=n.getAttribute('href'),th=q('.th',n),m=q('.m',n),t=q('.t',n);
box=document.createElement('div');box.id='sea-next';box.innerHTML='<div class="nx-th"></div><div class="nx-tx"><small>Épisode suivant</small><b></b><span class="nx-c">Lecture dans <i>5</i> s</span><div class="nx-bar"><u></u></div><div class="nx-bt"><button class="nx-go" type="button">▶ Regarder maintenant</button><button class="nx-x" type="button">Annuler</button></div></div>';
q('.nx-th',box).style.backgroundImage=th?th.style.backgroundImage:'';q('b',box).textContent=(m?(m.textContent.match(/[ÉE]pisode\s*\d+/i)||[''])[0]+' · ':'')+(t?t.textContent.trim():'');
box.addEventListener('click',function(e){e.stopPropagation()});var go=function(){stop();location.href=href.split('#')[0]+'#sea-auto'};
q('.nx-go',box).onclick=go;q('.nx-x',box).onclick=function(){if(tm){clearInterval(tm);tm=null}if(box){box.remove();box=null}if(rb)rb.style.bottom=''};st.appendChild(box);var s=5,i=q('i',box),u=q('u',box);setTimeout(function(){u.style.width='100%'},30);
tm=setInterval(function(){s--;i.textContent=Math.max(0,s);if(s<=0)go()},1000)}
new MutationObserver(function(){if(end.classList.contains('on'))rate();else stop()}).observe(end,{attributes:true,attributeFilter:['class']});
if(v){v.addEventListener('ended',function(){if(!q('.s2-ov.on,.s2-layer.on',st))rate()});v.addEventListener('play',stop)}
if(location.hash==='#sea-auto'){try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}var k=0,iv=setInterval(function(){var b=q('.s2-start .s2-big',st);if(b&&b.getBoundingClientRect().width>0){clearInterval(iv);b.click()}else if(++k>40)clearInterval(iv)},250)}}
document.addEventListener('keydown',function(e){var k=e.key,t=e.target;if(!(k===' '||k==='k'||k==='K'))return;if(t&&(/INPUT|TEXTAREA|SELECT|BUTTON/.test(t.tagName)||t.isContentEditable))return;var b=q('.sequence .s2 .s2-stage>.s2-start .s2-big');if(!b)return;var r=b.getBoundingClientRect();if(!r.width||r.bottom<0||r.top>innerHeight)return;e.preventDefault();e.stopImmediatePropagation();b.click()},true);
function unhide(){['#sep-car','#sep-about','.sequence .sea-com'].forEach(function(s){var e=q(s);if(e)e.classList.remove('sea-hide')})}
function go(){var car=q('#sep-car'),s2=q('.sequence .s2'),hd=q('#sep-head');if(!car||!s2||!hd||!q('#sea-tabs'))return false;if(q('#sea-cine'))return true;
var st=document.createElement('style');st.id='sea3-css';st.textContent=CSS;document.head.appendChild(st);
var old=q('#sea2-css');if(old)old.remove();
car.addEventListener('click',function(e){e.stopPropagation()});unhide();desc();run();autoNext();arrows();if(!q('.sea-h2',car)){var h2=document.createElement('h2');h2.className='sea-h2';h2.textContent='Épisodes';car.insertBefore(h2,q('.tr',car))}
band=document.createElement('div');band.id='sea-cine';var cur=q('#sep-car .tr>a.c.cur .th'),img=cur?cur.style.backgroundImage:'';band.innerHTML='<i style="background-image:'+img.replace(/"/g,"'")+'"></i><b></b>';document.body.appendChild(band);
place();requestAnimationFrame(function(){place();requestAnimationFrame(function(){document.documentElement.classList.add('sea-ready')})});addEventListener('resize',function(){unhide();place()});['fullscreenchange','webkitfullscreenchange'].forEach(function(n){document.addEventListener(n,function(){setTimeout(place,60);setTimeout(place,400)})});document.addEventListener('click',function(e){if(e.target&&e.target.closest&&e.target.closest('.b-fs')){setTimeout(place,80);setTimeout(place,400)}},true);addEventListener('load',place);if(window.ResizeObserver)new ResizeObserver(place).observe(document.body);
var k=0,iv=setInterval(function(){unhide();run();vus();place();if(++k>20)clearInterval(iv)},500);return true}
var n=0;(function t(){if(!go()&&++n<400)setTimeout(t,50)})();
})();



/* ===== TEST : fin de la vidéo = page marquée « Terminé » dans LearnyBox (met à jour la progression %) ===== */
(function () {
function marquer() {
var f = document.querySelector('.progression-confirm-form');
if (!f || f.getAttribute('data-sea-done')) return;
var vis = f.querySelector('.progression-confirm-button.se-visible');
// déjà terminé (bouton vert « Terminé ») : on ne renvoie rien, le formulaire LearnyBox bascule l'état
if (!vis || vis.classList.contains('btn-success')) { f.setAttribute('data-sea-done', '1'); return; }
f.setAttribute('data-sea-done', '1');
if (window.jQuery) jQuery(f).trigger('submit'); else vis.click();
var a = document.querySelector('#sep-car .tr>a.c.cur'); if (a) a.classList.add('sea-vu');
}
document.addEventListener('ended', function (e) { if (e.target && e.target.closest && e.target.closest('.s2')) marquer(); }, true);
})();
/* ===== FIN TEST fin de vidéo = Terminé ===== */


/* ===== TEST : vignettes épisodes façon Top 10 (grands numéros : orange plein = vu, contour = à voir) + coche verte sur les épisodes terminés ===== */
(function () {
var P = '#sep-car#sep-car ';
var css =
P + '.tr>a.c{position:relative;padding-left:44px!important}' +
P + '.tr>a.c>.sea-num{display:block;position:absolute;left:-4px;top:-2px;font:900 104px/1 "Bebas Neue",Impact,"Arial Black",sans-serif;font-style:normal;letter-spacing:-6px;color:transparent;-webkit-text-stroke:3px rgba(255,255,255,.55);z-index:0;pointer-events:none}' +
P + '.tr>a.c .th{position:relative;z-index:1;box-shadow:-10px 0 24px rgba(0,0,0,.55)}' +
P + '.tr>a.c.cur>.sea-num{-webkit-text-stroke:3px #ff721f}' +
P + '.tr>a.c.sea-vu>.sea-num{color:#ff721f;-webkit-text-stroke:0}' +
P + '.tr>a.c.sea-vu .th::before{content:"\\2713"!important;display:flex!important;position:absolute!important;top:8px!important;right:8px!important;left:auto!important;bottom:auto!important;width:28px!important;height:28px!important;padding:0!important;margin:0!important;border-radius:50%!important;background:#22A45D!important;color:#fff!important;font:900 15px/1 Lato,sans-serif!important;letter-spacing:0!important;text-transform:none!important;align-items:center!important;justify-content:center!important;box-shadow:0 2px 8px rgba(0,0,0,.45)!important;z-index:3!important;opacity:1!important}' +
'@media (max-width:991px){' + P + '.tr>a.c{padding-left:30px!important}' + P + '.tr>a.c>.sea-num{font-size:72px;letter-spacing:-4px;-webkit-text-stroke-width:2px}}';
var st = document.createElement('style'); st.id = 'sea-num-css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
function num() {
var cs = document.querySelectorAll('#sep-car .tr>a.c');
Array.prototype.forEach.call(cs, function (a, i) {
if (a.querySelector(':scope>.sea-num')) return;
var b = a.querySelector('.th>b'), n = (b && b.textContent.trim()) || String(i + 1);
var x = document.createElement('i'); x.className = 'sea-num'; x.textContent = n; a.insertBefore(x, a.firstChild);
});
return cs.length > 0;
}
var k = 0, iv = setInterval(function () { num(); if (++k > 40) clearInterval(iv); }, 250);
})();
/* ===== FIN TEST vignettes Top 10 ===== */


/* ===== TEST : aperçu de l'épisode (vignette + titre) au survol des flèches précédent / suivant ===== */
(function () {
var css =
'.sea-arw>.sea-pv{position:absolute;top:50%;width:260px;transform:translateY(-50%) scale(.96);opacity:0;pointer-events:none;transition:opacity .18s,transform .18s;background:rgba(20,10,5,.94);border:1px solid rgba(255,255,255,.12);border-radius:12px;overflow:hidden;box-shadow:0 14px 40px rgba(0,0,0,.55);text-align:left;font-style:normal;z-index:30}' +
'.sea-arw.next>.sea-pv{right:calc(100% + 14px)}.sea-arw.prev>.sea-pv{left:calc(100% + 14px)}' +
'.sea-arw:hover>.sea-pv{opacity:1;transform:translateY(-50%) scale(1)}' +
'.sea-arw:has(>.sea-pv)>span{display:none!important}' +
'.sea-pv>.im{display:block;position:relative;aspect-ratio:16/9;background:#2a1a12 center/cover no-repeat}' +
'.sea-pv>.im.vu::after{content:"\\2713";position:absolute;top:8px;right:8px;width:26px;height:26px;border-radius:50%;background:#22A45D;color:#fff;font:900 14px/26px Lato,sans-serif;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.45)}' +
'.sea-pv>small{display:block;padding:10px 12px 0;font:800 11px/1.2 Lato,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#FFB48A}' +
'.sea-pv>b{display:block;padding:3px 12px 12px;font:800 15px/1.3 Lato,sans-serif;color:#fff;white-space:normal}';
var st = document.createElement('style'); st.id = 'sea-pv-css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
function poser() {
var as = document.querySelectorAll('.sequence .s2 .sea-arw');
Array.prototype.forEach.call(as, function (e) {
if (e.querySelector(':scope>.sea-pv')) return;
var h = e.getAttribute('href') || '', id = (h.match(/idpage=(\d+)/) || [])[1];
var a = id && document.querySelector('#sep-car .tr>a.c[href*="idpage=' + id + '"]');
if (!a) return;
var th = a.querySelector('.th'), bg = th ? getComputedStyle(th).backgroundImage : '';
var img = th && th.querySelector('img'); if ((!bg || bg === 'none') && img) bg = 'url("' + img.src + '")';
var m = a.querySelector('.m'), t = a.querySelector('.t');
var pv = document.createElement('i'); pv.className = 'sea-pv';
var im = document.createElement('i'); im.className = 'im' + (a.classList.contains('sea-vu') ? ' vu' : ''); if (bg && bg !== 'none') im.style.backgroundImage = bg;
var sm = document.createElement('small'); sm.textContent = (e.classList.contains('prev') ? 'Précédent · ' : 'Suivant · ') + (m ? (m.textContent.match(/[ÉE]pisode\s*\d+/i) || [''])[0] : '');
var b = document.createElement('b'); b.textContent = t ? t.textContent.trim() : '';
pv.appendChild(im); pv.appendChild(sm); pv.appendChild(b); e.appendChild(pv);
});
}
var k = 0, iv = setInterval(function () { poser(); if (++k > 40) clearInterval(iv); }, 250);
})();
/* ===== FIN TEST aperçu flèches ===== */

/* ===== LECTEUR INTERACTIF : remplace Kumullus (SCORM masqué, pas supprimé) sur les épisodes 1, 2, 3, 5 et « Dire salut » ===== */
(function () {
var MAP = { "5012058": ["j1", "30015013"], "5013531": ["j2", "30419399"], "5013537": ["j3", "30419403"], "5013539": ["j5", "30453888"], "4717925": ["d1", "27723543"] };
var SRC = "https://cdn.jsdelivr.net/gh/Kangyii/smart-english-beginner-series-css@1e2728fe6e3efa6e348b9bce0fc6563afd75ce61/sei2-84378.js";
if (/^\/app\//.test(location.pathname)) return;
var pid = (location.search.match(/[?&]idpage=(\d+)/) || [])[1], e = pid && MAP[pid];
if (!e) return;
var st = document.createElement("style"); st.id = "sei2-hide";
st.textContent = "html body #element" + e[1] + ",html body.sed-ep #element" + e[1] + ".sep-vid{display:none!important}";
(document.head || document.documentElement).appendChild(st);
function pre() {
if (document.getElementById("sei2-" + e[0])) return true;
var t = document.getElementById("element" + e[1]);
if (!t || !t.parentNode) return false;
var d = document.createElement("div"); d.id = "sei2-" + e[0]; d.style.width = "100%";
t.parentNode.insertBefore(d, t); t.style.display = "none";
Array.prototype.forEach.call(t.querySelectorAll("iframe"), function (f) { f.src = "about:blank"; });
return true;
}
if (!pre()) document.addEventListener("DOMContentLoaded", pre);
var s = document.createElement("script"); s.src = SRC; (document.head || document.documentElement).appendChild(s);
})();
/* ===== FIN LECTEUR INTERACTIF ===== */

/* ===== A PROPOS DE L'EPISODE lisible sur fond sombre + pas de double pastille verte sur mobile ===== */
(function () {
var st = document.createElement('style'); st.id = 'sea-about-css';
st.textContent =
'body:has(#sep-head) #sep-about#sep-about{color:rgba(255,255,255,.72)!important}' +
'body:has(#sep-head) #sep-about h2{color:#fff!important}' +
'body:has(#sep-head) #sep-about .sea-dup{color:rgba(255,255,255,.82)!important}' +
'body:has(#sep-head) #sep-about .li,body:has(#sep-head) #sep-about .li span{color:rgba(255,255,255,.72)!important}' +
'body:has(#sep-head) #sep-about .li b{color:#fff!important}' +
'@media (max-width:991px){#sep-car#sep-car .tr>a.c.sea-vu .th::after{display:none!important}}';
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN A PROPOS LISIBLE ===== */

/* ===== MOBILE : épisodes incrustés dans la vidéo quand on met sur pause (comme sur ordi) ===== */
(function () {
var css =
'#sea-mcar{display:none}' +
'@media (max-width:991px){' +
'.s2-stage>#sea-mcar{display:block;position:absolute;left:0;right:0;bottom:46px;z-index:12;padding:26px 12px 8px;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.75) 45%);opacity:0;pointer-events:none;transition:opacity .25s}' +
'.s2-stage:not(.sea-run):not(:has(>.s2-start)):not(:has(.s2-layer.on,.s2-ov.on,.s2-end.on))>#sea-mcar{opacity:1;pointer-events:auto}' +
'#sea-mcar>b{display:block;margin:0 0 6px 2px;font:800 13px/1 Lato,sans-serif;color:#fff}' +
'#sea-mcar .r{display:flex;gap:8px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch}#sea-mcar .r::-webkit-scrollbar{display:none}' +
'#sea-mcar a{flex:0 0 auto;width:104px;text-decoration:none!important;color:#fff!important}' +
'#sea-mcar .th{display:block;position:relative;aspect-ratio:16/9;border-radius:7px;background:#2a1a12 center/cover no-repeat;border:2px solid transparent;box-sizing:border-box}' +
'#sea-mcar a.cur .th{border-color:#ff721f}' +
'#sea-mcar a.vu .th::after{content:"\\2713";position:absolute;top:4px;right:4px;width:18px;height:18px;border-radius:50%;background:#22A45D;color:#fff;font:900 11px/18px Lato,sans-serif;text-align:center}' +
'#sea-mcar span{display:block;margin-top:4px;font:800 11px/1.2 Lato,sans-serif;color:#FFB48A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
'#sea-mcar a.cur span{color:#ff721f}}';
var st = document.createElement('style'); st.id = 'sea-mcar-css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
function poser() {
var stg = document.querySelector('.sequence .s2 .s2-stage'), cs = document.querySelectorAll('#sep-car .tr>a.c');
if (!stg || !cs.length) return false;
var old = document.getElementById('sea-mcar');
var box = document.createElement('div'); box.id = 'sea-mcar';
var h = '<b>Épisodes</b><div class="r">';
Array.prototype.forEach.call(cs, function (a, i) {
var th = a.querySelector('.th'), bg = th ? getComputedStyle(th).backgroundImage : '';
var n = (a.querySelector('.th>b') || {}).textContent || String(i + 1);
h += '<a class="' + (a.classList.contains('cur') ? 'cur ' : '') + (a.classList.contains('sea-vu') ? 'vu' : '') + '" href="' + a.getAttribute('href') + '"><i class="th"' + (bg && bg !== 'none' ? ' style=\'background-image:' + bg.replace(/'/g, '%27') + '\'' : '') + '></i><span>Épisode ' + String(n).trim() + '</span></a>';
});
h += '</div>';
if (old) { if (old.getAttribute('data-sig') === h && old.parentNode === stg) return true; old.remove(); }
box.innerHTML = h; box.setAttribute('data-sig', h);
stg.appendChild(box);
var cur = box.querySelector('a.cur'); if (cur) box.querySelector('.r').scrollLeft = Math.max(0, cur.offsetLeft - 12);
return true;
}
var k = 0, iv = setInterval(function () { poser(); if (++k > 40) clearInterval(iv); }, 300);
})();
/* ===== FIN MOBILE épisodes sur pause ===== */

/* ===== PLEIN ÉCRAN : épisodes affichés sur pause (toutes tailles) + plein écran de secours au-dessus du header ===== */
(function () {
var F = '.s2-stage:is(.fs,.pfs)';
var css =
'[id^="sei2-"]:has(.s2-stage.pfs),.s2:has(>.s2-stage.pfs){z-index:2147483600!important}' +
F + ':not(:has(>#sep-car))>#sea-mcar{display:block;position:absolute;left:0;right:0;bottom:56px;z-index:12;padding:34px 24px 10px;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.78) 45%);opacity:0;pointer-events:none;transition:opacity .25s}' +
F + ':not(:has(>#sep-car)):not(.sea-run):not(:has(>.s2-start)):not(:has(.s2-layer.on,.s2-ov.on,.s2-end.on))>#sea-mcar{opacity:1;pointer-events:auto}' +
F + '>#sea-mcar>b{display:block;margin:0 0 8px 2px;font:800 15px/1 Lato,sans-serif;color:#fff}' +
F + '>#sea-mcar .r{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none}' + F + '>#sea-mcar .r::-webkit-scrollbar{display:none}' +
F + '>#sea-mcar a{flex:0 0 auto;width:clamp(104px,16vw,190px);text-decoration:none!important;color:#fff!important}' +
F + '>#sea-mcar .th{display:block;position:relative;aspect-ratio:16/9;border-radius:8px;background:#2a1a12 center/cover no-repeat;border:2px solid transparent;box-sizing:border-box}' +
F + '>#sea-mcar a.cur .th{border-color:#ff721f}' +
F + '>#sea-mcar a.vu .th::after{content:"\\2713";position:absolute;top:5px;right:5px;width:20px;height:20px;border-radius:50%;background:#22A45D;color:#fff;font:900 12px/20px Lato,sans-serif;text-align:center}' +
F + '>#sea-mcar span{display:block;margin-top:5px;font:800 12px/1.2 Lato,sans-serif;color:#FFB48A;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
F + '>#sea-mcar a.cur span{color:#ff721f}' +
/* commentaires : tout fond blanc restant passe en sombre (carte, champ, bulle) */
'body:has(#sep-head) .sea-com .sea-dk{background:rgba(255,255,255,.06)!important;border-color:rgba(255,255,255,.12)!important;color:rgba(255,255,255,.85)!important}';
var st = document.createElement('style'); st.id = 'sea-fs-css'; st.textContent = css; (document.head || document.documentElement).appendChild(st);
function blanc(e) {
var m = getComputedStyle(e).backgroundColor.match(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/);
return m && +m[1] > 235 && +m[2] > 235 && +m[3] > 235 && (m[4] === undefined || +m[4] > .5);
}
function sweep() {
if (!document.getElementById('sep-head')) return;
Array.prototype.forEach.call(document.querySelectorAll('.sea-com, .sea-com *'), function (e) {
if (e.classList.contains('sea-dk') || /^(BUTTON|IMG|SVG|PATH|I|SPAN|LABEL|A)$/i.test(e.tagName) || e.offsetWidth < 160) return;
if (blanc(e)) e.classList.add('sea-dk');
});
}
var t = 0;
function plan() { clearTimeout(t); t = setTimeout(sweep, 120); }
var obs = null, k = 0, iv = setInterval(function () { sweep(); var c = document.querySelector('.sea-com'); if (c && !obs && window.MutationObserver) { obs = new MutationObserver(plan); obs.observe(c, { childList: true, subtree: true }); } if (++k > 20) clearInterval(iv); }, 500);
})();
/* ===== FIN PLEIN ÉCRAN ===== */

/* ===== MOBILE : bande « Épisodes » sur pause seulement quand le téléphone est à l'horizontale ===== */
(function () {
var st = document.createElement('style'); st.id = 'sea-land-css';
st.textContent = '@media (max-width:991px) and (orientation:portrait){#sea-mcar{display:none!important}}';
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN MOBILE horizontale ===== */

/* ===== PLEIN ÉCRAN SUR TÉLÉPHONE : même design que sur ordi (ajustement de taille) ===== */
(function () {
var st = document.createElement('style'); st.id = 'sea-fsm-css';
st.textContent = '@media (max-width:991px){' +
'body:has(#sep-head) .s2-stage:is(.fs,.pfs)>#sep-car{padding:44px 28px 58px!important}' +
'.s2-stage:is(.fs,.pfs)>#sep-car .tr{display:flex!important;flex-wrap:nowrap!important;overflow-x:auto!important;scrollbar-width:none}' +
'.s2-stage:is(.fs,.pfs)>#sep-car .tr::-webkit-scrollbar{display:none}' +
'.s2-stage:is(.fs,.pfs)>#sep-car .tr>a.c{flex:0 0 auto!important;width:clamp(150px,22vw,230px)!important}' +
'.s2-stage:is(.fs,.pfs)>#sep-car .tr>a.c>.sea-num{font-size:74px!important;letter-spacing:-4px!important}' +
'.s2-stage:is(.fs,.pfs)>#sep-car .tr>a.c{padding-left:32px!important}' +
'.s2-stage:is(.fs,.pfs)>#sea-info{padding:18px 28px!important}.s2-stage:is(.fs,.pfs)>#sea-info p{display:none}}' +
'@media (max-width:991px) and (orientation:portrait){.s2-stage:is(.fs,.pfs)>#sep-car{display:none!important}}';
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN PLEIN ÉCRAN TÉLÉPHONE ===== */

/* ===== UNE SEULE RANGÉE « Épisodes » dans la vidéo (pas de doublon en plein écran téléphone) ===== */
(function () {
var st = document.createElement('style'); st.id = 'sea-dup-css';
st.textContent = '.s2-stage:has(>#sep-car)>#sea-mcar{display:none!important}' +
'.s2-stage>#sep-car>.hd,.s2-stage>#sep-car>.sea-next{display:none!important}';
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN UNE SEULE RANGÉE ===== */

/* ===== PLEIN ÉCRAN TÉLÉPHONE : rangée d'épisodes compacte (le bouton play reste visible) ===== */
(function () {
var P = 'body:has(#sep-head) .s2-stage:is(.fs,.pfs)>#sep-car';
var st = document.createElement('style'); st.id = 'sea-sm-css';
st.textContent = '@media (max-width:991px),(max-height:500px){' +
P + '{padding:10px 18px 48px!important;background:linear-gradient(rgba(0,0,0,0),rgba(0,0,0,.8) 35%)!important}' +
P + ' .sea-h2,' + P + '>.hd,' + P + ' .tr>a.c .t{display:none!important}' +
P + ' .tr{gap:10px!important}' +
P + ' .tr>a.c{width:clamp(92px,13vw,128px)!important;padding-left:22px!important}' +
P + ' .tr>a.c>.sea-num{font-size:46px!important;letter-spacing:-3px!important;-webkit-text-stroke-width:2px!important;top:0!important;left:-2px!important}' +
P + ' .tr>a.c .m{font-size:11px!important;margin-top:4px!important}' +
P + ' .tr>a.c.sea-vu .th::before{width:18px!important;height:18px!important;top:4px!important;right:4px!important;font-size:10px!important}}';
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN rangée compacte ===== */

/* ===== PLEIN ÉCRAN TÉLÉPHONE : titres des épisodes remis (sur une ligne) ===== */
(function () {
var P = 'body:has(#sep-head) .s2-stage:is(.fs,.pfs)>#sep-car';
var st = document.createElement('style'); st.id = 'sea-tt-css';
st.textContent = '@media (max-width:991px),(max-height:500px){' +
P + '{padding-bottom:42px!important}' +
P + ' .tr>a.c{width:clamp(92px,13vw,120px)!important}' +
P + ' .tr>a.c .m{margin-top:3px!important;line-height:1.2!important}' +
P + ' .tr>a.c .t{display:block!important;font-size:11px!important;line-height:1.25!important;margin-top:1px!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;-webkit-line-clamp:unset!important}}';
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN titres plein écran ===== */

/* ===== MOBILE : encart « Crée ton mot de passe » compact ===== */
(function () {
var B = '#se-ep1-pwd#se-ep1-pwd';
var st = document.createElement('style'); st.id = 'sea-pm-css';
st.textContent = '@media (max-width:991px){' +
B + '{padding:12px 14px!important;gap:8px!important;border-radius:12px!important}' +
'#sea-info>' + B + '{margin:14px 0 4px!important}' +
B + ' .se-p-t{font-size:15px!important;margin:0 0 2px!important}' +
B + ' .se-p-s{font-size:12px!important;line-height:1.35!important}' +
B + ' .se-p-line{flex-direction:row!important;gap:6px!important}' +
B + ' input{padding:9px 38px 9px 12px!important;font-size:16px!important;border-radius:9px!important}' +
B + ' .se-p-eye{padding:6px!important}' +
B + ' .se-p-ok{min-height:40px!important;padding:0 14px!important;font-size:13px!important;border-radius:9px!important}' +
B + ' .se-p-hint{display:none!important}' +
B + ' .se-p-msg{min-height:0!important;margin-top:4px!important}' + B + ' .se-p-msg:empty{display:none!important}}';
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN encart compact ===== */

/* ===== VIDÉO collée sous le header, sans coins arrondis (ordi + mobile) ===== */
(function () {
var st = document.createElement('style'); st.id = 'sea-top-css';
st.textContent = 'body:has(#sep-head) .sequence .s2,body:has(#sep-head) .sequence .s2 .s2-stage:not(.fs):not(.pfs),body:has(#sep-head) .sequence .s2 .s2-start{border-radius:0!important}';
(document.head || document.documentElement).appendChild(st);
function coller() {
var s2 = document.querySelector('.sequence .s2'), h = document.querySelector('.line:has(.se-navbar-inner)');
if (!s2 || !h || !document.getElementById('sep-head')) return;
var stg = s2.querySelector('.s2-stage'); if (stg && stg.matches('.fs,.pfs')) return;
var cur = parseFloat(s2.style.marginTop) || 0, y = window.scrollY || 0;
if (y > 5) return;
var gap = (s2.getBoundingClientRect().top + y) - (h.getBoundingClientRect().bottom + y);
if (Math.abs(gap) < 1) return;
s2.style.setProperty('margin-top', (cur - gap) + 'px', 'important'); s2.dataset.seaTop = '1';
}
var k = 0, iv = setInterval(function () { coller(); if (++k > 30) clearInterval(iv); }, 300);
addEventListener('resize', function () { setTimeout(coller, 120); });
})();
/* ===== FIN vidéo collée ===== */

/* ===== MOBILE : pas de barre du bas (Accueil / play / Profil) sur les pages épisodes ===== */
(function () {
var st = document.createElement('style'); st.id = 'sea-tb-css';
st.textContent = '@media (max-width:991px){body:has(#sep-head) .se-tabbar{display:none!important}body:has(#sep-head){padding-bottom:0!important}}';
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN barre du bas ===== */
/* ===== CROIX : passe UNE activité de la série (pas toutes) ===== */
(function () {
document.addEventListener('click', function (e) {
var b = e.target && e.target.closest && e.target.closest('.s2-card .se-skip'); if (!b) return;
var r = b.closest('div.s2[id^="sei2-"]') || document.querySelector('div.s2[id^="sei2-"]'); if (!r || typeof r.__skipPop !== 'function') return;
e.preventDefault(); e.stopImmediatePropagation(); r.__skipPop();
}, true);
})();
/* ===== FIN croix ===== */
/* ===== FIN D'ÉPISODE : téléphone vertical, le bloc de fin passe sous forme de panneau (plus coincé dans la vidéo) ===== */
(function () {
var st = document.createElement('style'); st.id = 'sea-end-m';
st.textContent = "@media (max-width:767px) and (orientation:portrait){.s2-stage:not(.fs):not(.pfs):has(>.s2-end.on){aspect-ratio:auto!important;container-type:inline-size!important;height:auto!important;min-height:56.25vw;display:flex!important;flex-direction:column;background:#1c100a!important}.s2-stage:not(.fs):not(.pfs)>.s2-end.on{position:relative!important;inset:auto!important;order:2;display:block!important;padding:22px 18px 24px!important;background:none!important;text-align:center}.s2-stage:not(.fs):not(.pfs):has(>.s2-end.on)>#sea-next{position:relative!important;inset:auto!important;left:auto!important;right:auto!important;top:auto!important;bottom:auto!important;order:1;margin:14px 14px 0!important;width:auto!important;max-width:none!important;transform:none!important}.s2-stage:not(.fs):not(.pfs)>.s2-end.on .in{max-width:none!important;width:100%!important;transform:none!important}.s2-stage:not(.fs):not(.pfs)>.s2-end.on h3{font-size:21px!important;line-height:1.25!important;margin:0 0 10px!important}.s2-stage:not(.fs):not(.pfs)>.s2-end.on .in>div:not(#sea-rate){font-size:14px!important;line-height:1.5!important}.s2-stage:not(.fs):not(.pfs)>.s2-end.on .in>div:not(#sea-rate) *{font-size:inherit!important}.s2-stage:not(.fs):not(.pfs)>.s2-end.on #sea-rate{margin:20px 0 0!important;padding:16px 0 0!important;border-top:1px solid rgba(255,255,255,.12)}.s2-stage:not(.fs):not(.pfs)>.s2-end.on #sea-rate>b{font-size:16px!important}.s2-stage:not(.fs):not(.pfs)>.s2-end.on #sea-rate .rt-st button{font-size:34px!important;width:auto!important;height:auto!important}.s2-stage:not(.fs):not(.pfs)>.s2-end.on #sea-rate .rt-bt{justify-content:center}.s2-stage:not(.fs):not(.pfs)>.s2-end.on #sea-rate .rt-bt button,.s2-stage:not(.fs):not(.pfs)>.s2-end.on .x-redo{font-size:14px!important;padding:10px 16px!important;height:auto!important}.s2-stage:not(.fs):not(.pfs)>.s2-end.on .x-redo{margin-top:18px!important}.s2-stage:not(.fs):not(.pfs):has(>.s2-end.on)>*:not(.s2-end):not(#sea-next){visibility:hidden!important}}";
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN fin d'épisode mobile ===== */
/* ===== FIN DE L'ÉPISODE 5 (page Early Access dans la vidéo) : téléphone vertical ===== */
(function () {
var st = document.createElement('style'); st.id = 'sea-end-ea-m';
st.textContent = "@media (max-width:767px) and (orientation:portrait){.s2 .s2-stage:not(.fs):not(.pfs)>.s2-end.se-ea.on{display:flex!important;flex-direction:column;padding:0!important;background:#fff!important}.s2 .s2-stage:not(.fs):not(.pfs)>.s2-end.se-ea.on .in{position:relative!important;order:1;height:auto!important;flex-wrap:wrap;justify-content:center;gap:10px 12px!important;padding:14px 12px!important;max-width:none!important;width:100%!important}.s2 .s2-stage:not(.fs):not(.pfs)>.s2-end.se-ea.on #sea-rate{flex-wrap:wrap;justify-content:center;gap:8px 12px!important;border:0!important;padding:0!important}.s2 .s2-stage:not(.fs):not(.pfs)>.s2-end.se-ea.on #sea-rate>b{display:block!important;width:100%;text-align:center;white-space:normal!important;font-size:15px!important;color:#fff!important}.s2 .s2-stage:not(.fs):not(.pfs)>.s2-end.se-ea.on #sea-rate .rt-st button{font-size:30px!important}.s2 .s2-stage:not(.fs):not(.pfs)>.s2-end.se-ea.on #sea-rate textarea{display:none!important}.s2 .s2-stage:not(.fs):not(.pfs)>.s2-end.se-ea.on .x-redo{margin:0!important;font-size:13px!important;padding:8px 14px!important}.s2 .s2-stage:not(.fs):not(.pfs)>.s2-end.se-ea.on .se-ea-f{position:relative!important;order:2;inset:auto!important;width:100%!important;height:78vh!important;display:block}}";
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN fin ép. 5 mobile ===== */
/* ===== FIN D'ÉPISODE (ordi + mobile) : seulement « Qu'as-tu pensé de cet épisode ? » (titre et message masqués, pas supprimés) ; sur ordi / téléphone horizontal « Épisode suivant » à droite, sans chevauchement ===== */
(function () {
var st = document.createElement('style'); st.id = 'sea-end-d';
st.textContent = ".s2 .s2-end .in>h3,.s2 .s2-end .in>img,.s2 .s2-end .in>div:not(#sea-rate){display:none!important}.s2 .s2-stage>.s2-end.on #sea-rate{margin-top:0!important;border-top:0!important;padding-top:0!important}.s2-stage:has(>.s2-end.on)>.sea-pt{opacity:0!important}@media (min-width:768px),(orientation:landscape){.s2-stage:has(>.s2-end.on):has(>#sea-next)>.s2-end.on{justify-content:flex-start!important;padding:24px calc(5% + min(420px,44%) + 28px) 24px 5%!important;overflow-y:auto!important}.s2-stage:has(>.s2-end.on):has(>#sea-next)>.s2-end.on .in{max-width:none!important;width:100%!important;margin:auto 0!important}.s2-stage:has(>.s2-end.on):has(>#sea-next)>.s2-end.on #sea-rate>b{font-size:clamp(18px,2.1vw,24px)!important;margin-bottom:8px!important}.s2-stage:has(>.s2-end.on):has(>#sea-next)>.s2-end.on #sea-rate .rt-st{margin:0 0 10px!important}.s2-stage:has(>.s2-end.on):has(>#sea-next)>.s2-end.on #sea-rate textarea{height:52px!important;min-height:0!important;margin-bottom:10px!important}.s2-stage:has(>.s2-end.on):has(>#sea-next)>.s2-end.on .x-redo{margin-top:12px!important}.s2-stage:has(>.s2-end.on):has(>#sea-next)>#sea-next{left:auto!important;right:5%!important;top:50%!important;bottom:auto!important;transform:translateY(-50%)!important;width:min(420px,44%)!important;max-width:none!important;box-sizing:border-box}}";
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN fin d'épisode ===== */
/* ===== COMMENTAIRES (toutes les pages) : texte d'invitation dans la zone de commentaire ===== */
(function () {
if (/^\/app\//.test(location.pathname)) return; // toutes les pages de la formation
var T = "Qu'as-tu pensé de cet épisode ?";
function put() { [].forEach.call(document.querySelectorAll('#addCommentForm textarea'), function (t) { if (t.getAttribute('placeholder') !== T) t.setAttribute('placeholder', T); }); }
put(); document.addEventListener('DOMContentLoaded', put); addEventListener('load', put);
var k = 0, iv = setInterval(function () { put(); if (++k > 40) clearInterval(iv); }, 250);
})();
/* ===== FIN texte commentaires ===== */
/* ===== COMMENTAIRES — design A « Fil de discussion » (ordi + mobile) : rien n'est supprimé, seulement restylé ===== */
(function () {
var P = 'body:has(#sep-head) .sea-com';
var css =
P + ' .head h4{display:flex!important;align-items:baseline;gap:10px;font:800 28px/1.2 "Bricolage Grotesque",sans-serif!important;color:#fff!important;margin:0!important}' +
P + ' .head h4 .fa{display:none!important}' + P + ' .head h4 .sea-cn{color:#FF721F!important}' +
P + ' .comments>.media:has(#addCommentForm){display:flex!important;gap:16px;align-items:flex-start;margin:22px 0 30px!important;padding:0!important;background:none!important;border:0!important;overflow:visible!important}' +
P + ' .comments>.media:has(#addCommentForm)>.media-left{padding:0!important;flex:none}' +
P + ' .comments>.media:has(#addCommentForm)>.media-body{padding:0!important;margin:0!important;flex:1;min-width:0;width:auto!important;overflow:visible!important}' +
P + ' .img-circle{width:44px!important;height:44px!important;border-radius:50%!important;background-size:cover!important;background-position:center!important}' +
P + ' #addCommentForm{display:flex!important;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 16px;margin:0!important}' +
P + ' #addCommentForm #error{flex-basis:100%}' + P + ' #addCommentForm #error:empty{display:none}' +
P + ' #addCommentForm #groupmessage{flex-basis:100%;margin:0!important}' +
P + ' #addCommentForm #groupnotification,' + P + ' #addCommentForm .form-actions{margin:0!important;padding:0!important;background:none!important;border:0!important}' +
P + ' .talkbubble{background:none!important;border:0!important;padding:0!important;box-shadow:none!important}' + P + ' .talkbubble:before,' + P + ' .talkbubble:after{display:none!important}' +
P + ' textarea{width:100%!important;box-sizing:border-box!important;min-height:58px;padding:14px 16px!important;border-radius:14px!important;border:1.5px solid rgba(255,255,255,.16)!important;background:rgba(255,255,255,.05)!important;color:#fff!important;font:15px/1.5 "DM Sans",sans-serif!important;box-shadow:none!important;resize:vertical}' +
P + ' textarea:focus{border-color:#FF721F!important;outline:none!important}' + P + ' textarea::placeholder{color:rgba(255,255,255,.45)!important}' +
P + ' #groupnotification label{display:flex!important;align-items:center;gap:8px;margin:0!important;font:13px "DM Sans",sans-serif!important;color:rgba(255,255,255,.65)!important;cursor:pointer}' +
P + ' #groupnotification input{accent-color:#FF721F;width:16px;height:16px;margin:0!important}' +
P + ' #addCommentForm button,' + P + ' .comment form button.btn:not(.btn-link){border:0!important;border-radius:999px!important;padding:12px 26px!important;background:#FF721F!important;color:#fff!important;font:700 14px "DM Sans",sans-serif!important;text-transform:none!important;box-shadow:none!important;min-height:44px}' +
P + ' .comments-content .comment{display:grid!important;grid-template-columns:44px minmax(0,1fr);column-gap:16px;margin:0 0 24px!important;padding:0!important;background:none!important;border:0!important;overflow:visible!important;width:auto!important}' +
P + ' .comment>.media-left{display:block!important;grid-column:1;grid-row:1 / span 2;float:none!important;padding:0!important;margin:0!important}' +
P + ' .comment>.media-body{grid-column:2;width:auto!important;min-width:0;overflow:visible!important;padding:0!important}' +
P + ' .comment>.btn-show-answers{display:none!important}' +
P + ' .comment>.childrens{grid-column:2;width:auto!important;max-width:100%;margin:10px 0 0!important;padding:0 0 0 18px!important;border-left:2px solid rgba(255,114,31,.5)}' +
P + ' .comment>.childrens:not(:has(.comment)){display:none!important}' +
P + ' .comment.reply_to{grid-template-columns:36px minmax(0,1fr);column-gap:14px;margin:0 0 12px!important}' +
P + ' .comment.reply_to .img-circle{width:36px!important;height:36px!important}' +
P + ' .comment .name{display:flex!important;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:0 0 4px!important;font:15px "DM Sans",sans-serif!important;color:#fff!important}' +
P + ' .comment .name .sea-nm{font-weight:700;color:#fff}' +
P + ' .comment .name .date{font:400 13px "DM Sans",sans-serif!important;color:rgba(255,255,255,.5)!important;margin:0!important}' +
P + ' .comment .name .sea-prof{font:700 11px/1 "DM Sans",sans-serif;letter-spacing:.04em;text-transform:uppercase;color:#fff!important;background:#FF721F;border-radius:6px;padding:4px 7px}' +
P + ' .comment .media-body>p{margin:0 0 4px!important;font:15px/1.55 "DM Sans",sans-serif!important;color:rgba(255,255,255,.86)!important;overflow-wrap:anywhere}' +
P + ' .comment-actions-block{display:flex!important;align-items:center;gap:18px;margin:0!important}' +
P + ' .comment-actions-block .reply,' + P + ' .comment-actions-block .actions{float:none!important;margin:0!important}' +
P + ' .comment-actions-block a.reply{display:inline-block;padding:6px 0!important;font:700 13px "DM Sans",sans-serif!important;color:rgba(255,255,255,.7)!important;text-decoration:none!important}' +
P + ' .comment-actions-block a.reply:hover{color:#FF8A45!important}' +
P + ' .comment-show-actions{color:rgba(255,255,255,.5)!important;padding:6px 4px;cursor:pointer}' +
P + ' #shownextelements{text-align:center;margin:6px 0 0!important;background:none!important;border:0!important}' +
P + ' #shownextelements a{display:inline-block!important;padding:11px 22px!important;border:1px solid rgba(255,255,255,.18)!important;border-radius:999px!important;background:none!important;font:700 13px "DM Sans",sans-serif!important;color:rgba(255,255,255,.8)!important;text-decoration:none!important;width:auto!important}' +
'@media (max-width:767px){' +
P + ' .head h4{font-size:22px!important}' +
P + ' .comments>.media:has(#addCommentForm)>.media-left{display:none!important}' +
P + ' .comments>.media:has(#addCommentForm){margin:16px 0 24px!important}' +
P + ' textarea{font-size:16px!important}' +
P + ' .comments-content .comment{grid-template-columns:38px minmax(0,1fr);column-gap:12px}' +
P + ' .img-circle{width:38px!important;height:38px!important}' +
P + ' .comment.reply_to{grid-template-columns:30px minmax(0,1fr);column-gap:10px}' +
P + ' .comment.reply_to .img-circle{width:30px!important;height:30px!important}' +
P + ' .comment>.childrens{padding-left:12px!important}' +
P + ' .comment-actions-block a.reply{padding:11px 0!important}' +
P + ' #addCommentForm button{padding:12px 22px!important}}';
var st = document.createElement('style'); st.id = 'sea-com-a'; st.textContent = css;
(document.head || document.documentElement).appendChild(st);

function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function nom(t) {
t = t.replace(/\s*-\s*$/, '').replace(/\s+/g, ' ').trim();
var w = t.split(' '), h = w.length / 2;
if (w.length % 2 === 0 && w.slice(0, h).join(' ') === w.slice(h).join(' ')) t = w.slice(0, h).join(' ');
return t;
}
function quand(d) {
var m = String(d).trim().match(/^(\d+)\s*(min|h|j|s|sem|mois|an)s?$/i);
return m ? 'il y a ' + m[1] + ' ' + m[2] : String(d).trim();
}
function soigner() {
var box = document.querySelector('.sea-com'); if (!box) return;
[].forEach.call(box.querySelectorAll('.comment .name:not([data-sea])'), function (n) {
var d = n.querySelector('.date'), dt = d ? d.textContent : '';
var t = n.textContent; if (dt) t = t.slice(0, t.lastIndexOf(dt));
var nm = nom(t); if (!nm) return;
n.setAttribute('data-sea', '1');
n.innerHTML = '<span class="sea-nm">' + esc(nm) + '</span>' + (/^Johan Carrion\b/i.test(nm) ? '<span class="sea-prof">Fondateur</span>' : '') + (dt ? '<span class="date">' + esc(quand(dt)) + '</span>' : '');
});
[].forEach.call(box.querySelectorAll('.comment>.btn-show-answers:not([data-sea])'), function (b) {
b.setAttribute('data-sea', '1'); if (/afficher/i.test(b.textContent)) b.click();
});
var h = box.querySelector('.head h4'), n2 = box.querySelectorAll('.comment').length;
if (h && h.getAttribute('data-sea') !== String(n2)) { h.setAttribute('data-sea', String(n2)); h.innerHTML = 'Commentaires' + (n2 ? ' <span class="sea-cn">' + n2 + '</span>' : ''); }
}
var tm = 0; function plus_tard() { clearTimeout(tm); tm = setTimeout(soigner, 120); }
function go() { soigner(); var b = document.querySelector('.sea-com'); if (b && !b.__seaObs) { b.__seaObs = 1; new MutationObserver(plus_tard).observe(b, { childList: true, subtree: true }); } }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
var k = 0, iv = setInterval(function () { go(); if (++k > 24) clearInterval(iv); }, 500);
})();
/* ===== FIN commentaires design A ===== */
/* ===== COMMENTAIRES — DA complète : survols, focus, cases à cocher, menu « ··· », formulaire de réponse, page de modification (ordi + mobile) ===== */
(function () {
var P = 'body:has(#sep-head) .sea-com';
var css =
/* liens d'action : plus de pastille orange au survol */
P + ' .comment-actions-block a,' + P + ' .comment-actions-block a:hover,' + P + ' .comment-actions-block a:focus,' + P + ' .comment-actions-block a:active{background:none!important;box-shadow:none!important;border-radius:6px!important}' +
P + ' .comment-actions-block a{display:inline-block;padding:6px 0!important;font:700 13px "DM Sans",sans-serif!important;color:rgba(255,255,255,.7)!important;text-decoration:none!important;transition:color .15s}' +
P + ' .comment-actions-block a:hover{color:#FF8A45!important}' +
P + ' .comment-show-actions{display:inline-flex!important;align-items:center;justify-content:center;min-width:32px;height:32px;border-radius:8px;color:rgba(255,255,255,.55)!important;transition:background .15s,color .15s}' +
P + ' .comment-show-actions:hover,' + P + ' .open>.comment-show-actions{background:rgba(255,255,255,.08)!important;color:#fff!important}' +
/* boutons orange : survol / focus cohérents */
P + ' #addCommentForm button,' + P + ' #ContentReponse .btn-primary{transition:background .15s,transform .15s!important}' +
P + ' #addCommentForm button:hover,' + P + ' #ContentReponse .btn-primary:hover{background:#FF8A45!important;opacity:1!important;transform:translateY(-1px)!important;box-shadow:0 6px 16px rgba(255,114,31,.25)!important}' +
P + ' #addCommentForm button:focus,' + P + ' #ContentReponse .btn-primary:focus{background:#FF721F!important}' +
P + ' button:focus-visible,' + P + ' a:focus-visible,' + P + ' input:focus-visible,' + P + ' .comment-show-actions:focus-visible{outline:2px solid #FFB48A!important;outline-offset:2px!important}' +
/* cases à cocher (formulaire principal = plugin uniform ; réponse = case native) */
P + ' .checker,' + P + ' .checker span{width:18px!important;height:18px!important;margin:0!important;padding:0!important;background:none!important}' +
P + ' .checker span{display:inline-grid!important;place-content:center;box-sizing:border-box;border:1.5px solid rgba(255,255,255,.4)!important;border-radius:5px!important;transition:background .15s,border-color .15s}' +
P + ' .checker:hover span{border-color:#FF8A45!important}' +
P + ' .checker span.checked{background:#FF721F!important;border-color:#FF721F!important}' +
P + ' .checker span.checked::after{content:"";width:9px;height:5px;margin-top:-2px;border-left:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(-45deg)}' +
P + ' .checker input{width:18px!important;height:18px!important;margin:0!important;cursor:pointer}' +
P + ' #ContentReponse input[type=checkbox]{-webkit-appearance:none;appearance:none;flex:none;width:18px;height:18px;margin:0!important;border:1.5px solid rgba(255,255,255,.4);border-radius:5px;background:none;display:inline-grid;place-content:center;cursor:pointer;position:static!important}' +
P + ' #ContentReponse input[type=checkbox]:hover{border-color:#FF8A45}' +
P + ' #ContentReponse input[type=checkbox]:checked{background:#FF721F;border-color:#FF721F}' +
P + ' #ContentReponse input[type=checkbox]:checked::after{content:"";width:9px;height:5px;margin-top:-2px;border-left:2px solid #fff;border-bottom:2px solid #fff;transform:rotate(-45deg)}' +
/* menu « ··· » sombre */
P + ' .comment-dropdown-menu{background:#24160E!important;border:1px solid rgba(255,255,255,.12)!important;border-radius:12px!important;box-shadow:0 14px 34px rgba(0,0,0,.55)!important;padding:6px!important;min-width:190px!important;margin-top:6px!important}' +
P + ' .comment-dropdown-menu li{list-style:none;margin:0!important}' + P + ' .comment-dropdown-menu form{margin:0!important}' +
P + ' .comment-dropdown-menu button,' + P + ' .comment-dropdown-menu a{display:flex!important;align-items:center;gap:10px;width:100%;box-sizing:border-box;text-align:left;padding:10px 12px!important;border:0!important;border-radius:8px!important;background:none!important;color:rgba(255,255,255,.85)!important;font:500 14px "DM Sans",sans-serif!important;text-decoration:none!important;white-space:nowrap}' +
P + ' .comment-dropdown-menu button:hover,' + P + ' .comment-dropdown-menu a:hover{background:rgba(255,255,255,.08)!important;color:#fff!important}' +
P + ' .comment-dropdown-menu li:last-child button,' + P + ' .comment-dropdown-menu li:last-child a{color:#FF8A7A!important}' +
P + ' .comment-dropdown-menu .fa{width:14px;text-align:center;opacity:.7}' +
/* formulaire de réponse : dans le fil, pas en pleine largeur */
P + ' .comment>#ContentReponse{grid-column:2;margin:12px 0 10px!important;padding:16px!important;background:rgba(255,255,255,.04)!important;border:1px solid rgba(255,255,255,.08)!important;border-radius:16px!important;box-shadow:none!important;width:auto!important;box-sizing:border-box}' +
P + ' #addReponseForm{margin:0!important}' + P + ' #addReponseForm .form-group{margin:0 0 12px!important}' +
P + ' #addReponseForm .control-label{position:absolute!important;width:1px!important;height:1px!important;overflow:hidden!important;clip:rect(0 0 0 0)!important;margin:0!important;padding:0!important}' +
P + ' #addReponseForm .checkbox{display:flex!important;align-items:center;gap:8px;margin:0!important;padding:0!important;min-height:0!important}' +
P + ' #addReponseForm .checkbox label{margin:0!important;padding:0!important;font:13px "DM Sans",sans-serif!important;color:rgba(255,255,255,.65)!important;cursor:pointer}' +
P + ' #addReponseForm .controls:has(#submit-reponse){display:flex!important;flex-wrap:wrap;gap:10px;align-items:center}' +
P + ' #ContentReponse .btn{border-radius:999px!important;padding:11px 22px!important;min-height:44px;font:700 14px "DM Sans",sans-serif!important;text-transform:none!important;box-shadow:none!important;border:0!important}' +
P + ' #ContentReponse .btn-primary{background:#FF721F!important;color:#fff!important}' + P + ' #ContentReponse .btn-primary .fa{display:none}' +
P + ' #ContentReponse .btn-default{background:none!important;border:1px solid rgba(255,255,255,.2)!important;color:rgba(255,255,255,.8)!important}' +
P + ' #ContentReponse .btn-default:hover{border-color:rgba(255,255,255,.45)!important;color:#fff!important}' +
/* « Afficher les commentaires suivants » */
P + ' #shownextelements a{transition:border-color .15s,color .15s}' + P + ' #shownextelements a:hover{border-color:#FF721F!important;color:#fff!important;background:none!important}' +
/* liens dans le texte d'un commentaire */
P + ' .comment .media-body>p a{color:#FF8A45!important;text-decoration:underline!important}' +
'@media (max-width:767px){' + P + ' .comment>#ContentReponse{grid-column:1 / -1;padding:14px!important}' + P + ' #ContentReponse .btn{flex:1 1 auto}}';
/* page « Modification d'un commentaire » : bouton Valider aux couleurs du site */
if (/^\/formation\/commentaire\//.test(location.pathname)) css += '.btn:has(.fa-check){border:0!important;border-radius:999px!important;padding:11px 24px!important;background:#FF721F!important;color:#fff!important;font:700 14px "DM Sans",sans-serif!important;box-shadow:none!important}.btn:has(.fa-check):hover{background:#FF8A45!important}.btn:has(.fa-check):focus-visible{outline:2px solid #FFB48A!important;outline-offset:2px}';
var st = document.createElement('style'); st.id = 'sea-com-b'; st.textContent = css;
(document.head || document.documentElement).appendChild(st);
// placeholder du formulaire de réponse
function ph() { [].forEach.call(document.querySelectorAll('#addReponseForm textarea'), function (t) { if (t.getAttribute('placeholder') !== 'Écris ta réponse…') t.setAttribute('placeholder', 'Écris ta réponse…'); }); }
document.addEventListener('click', function () { setTimeout(ph, 300); setTimeout(ph, 1200); }, true);
})();
/* ===== FIN DA commentaires ===== */
/* ===== COMMENTAIRES : « Répondre » / « Modifier » / « ··· » en vrais boutons (ordi + mobile) ===== */
(function () {
var P = 'body:has(#sep-head) .sea-com', A = P + ' .comment-actions-block a.reply.btn-link';
var css =
P + ' .comment-actions-block{flex-wrap:wrap;gap:8px!important;margin-top:6px!important}' +
P + ' .comment-actions-block div.reply{display:flex!important;flex-wrap:nowrap;gap:8px}' +
A + '{display:inline-flex!important;align-items:center;gap:7px;box-sizing:border-box;min-height:34px;padding:7px 14px!important;border:1px solid rgba(255,255,255,.18)!important;border-radius:999px!important;background:rgba(255,255,255,.04)!important;color:rgba(255,255,255,.88)!important;font:700 13px/1 "DM Sans",sans-serif!important;text-decoration:none!important;transition:border-color .15s,background .15s,color .15s}' +
A + ':hover,' + A + ':focus{border-color:#FF721F!important;background:rgba(255,114,31,.14)!important;color:#fff!important}' +
A + ' i.fa{display:inline-block!important;margin:0!important;font-size:12px!important;color:#FF8A45!important;width:auto!important}' +
A + ' i.fa-caret-right::before{content:"\\f112"}' +
P + ' .comment-actions-block .comment-show-actions{box-sizing:border-box;width:34px;min-width:34px;height:34px;padding:0!important;border:1px solid rgba(255,255,255,.18)!important;border-radius:50%!important;background:rgba(255,255,255,.04)!important;font-weight:700;letter-spacing:1px}' +
P + ' .comment-actions-block .comment-show-actions:hover,' + P + ' .comment-actions-block .open>.comment-show-actions{border-color:#FF721F!important;background:rgba(255,114,31,.14)!important;color:#fff!important}' +
'@media (max-width:767px){' + A + '{min-height:40px;padding:9px 13px!important}' + P + ' .comment-actions-block .comment-show-actions{width:40px;min-width:40px;height:40px}}';
var st = document.createElement('style'); st.id = 'sea-com-c'; st.textContent = css;
(document.head || document.documentElement).appendChild(st);
})();
/* ===== FIN boutons commentaires ===== */
