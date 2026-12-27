---
theme: default
title: SecureDocs · Audit offensif et sécurisation
titleTemplate: '%s'
info: |
  Projet 1 — Sécurité des applications — ENSET Mohammedia.
  Audit offensif et sécurisation de SecureDocs, application de gestion de documents confidentiels.
  Présentation Slidev en français.
author: Abdellatif Machnaoui & Belagraa Zakariyae
favicon: /favicon.svg
duration: 10min
lang: fr
colorSchema: light
aspectRatio: 16/9
canvasWidth: 1280
transition: fade
fonts:
  sans: Geist
  provider: none
  local: Geist
drawings:
  enabled: false
defaults:
  layout: default
  class: ''
---

<section class="cover-slide">
  <div class="cover-brand">
    <img src="/logos/enset-logo.png" alt="ENSET Mohammedia — Université Hassan II de Casablanca" />
  </div>
  <p class="eyebrow cover-event">Projet 1 · Sécurité des applications</p>
  <h1 class="cover-title">SecureDocs</h1>
  <p class="cover-vision">Audit offensif et sécurisation d'une application de gestion de documents confidentiels.</p>
  <div class="cover-team">
    <span class="team-name">ENSET Mohammedia</span>
    <span>Abdellatif Machnaoui &amp; Belagraa Zakariyae</span>
  </div>
</section>

<!--
## Objectif
Présenter le projet SecureDocs et annoncer la démarche : développement d'une application volontairement vulnérable, audit offensif, puis corrections proposées.

## Durée conseillée — 25 s
- Se présenter, nommer le module et le projet.
- Annoncer la question centrale : l'application fonctionne, mais que se passe-t-il quand on attaque ses contrôles d'accès et ses entrées ?
- Ne pas détailler les cinq vulnérabilités dès la couverture.

## Transition
« Commençons par le contexte et le périmètre. »
-->

---
title: Contexte et objectif
---

<section class="context-slide">
  <p class="eyebrow">Contexte et objectif</p>
  <h1>Une application simple,<br /><span class="blue">cinq failles à prouver.</span></h1>
  <blockquote class="context-quote">« Chaque utilisateur gère ses documents confidentiels ; l'administrateur gère les comptes. »</blockquote>
  <div class="context-grid">
    <div class="context-item accent">
      <strong>L'application</strong>
      <p>Spring Boot 3.4, Spring Security, JWT, PostgreSQL 16, API REST documentée par OpenAPI et interface HTML/CSS/JS minimale.</p>
    </div>
    <div class="context-item">
      <strong>Le périmètre</strong>
      <p>Environnement local uniquement, données fictives, trois comptes de démonstration : <code>alice</code>, <code>bob</code> et <code>admin</code>.</p>
    </div>
    <div class="context-item">
      <strong>L'objectif</strong>
      <p>Version v1.0 volontairement vulnérable : confirmer cinq scénarios, documenter les preuves, l'impact et les corrections proposées.</p>
    </div>
  </div>
</section>

<!--
## Objectif
Poser le cadre : une application fonctionnelle mais volontairement non durcie, sur laquelle on va démontrer cinq vulnérabilités.

## Durée conseillée — 30 s
- Rappeler les fonctionnalités : inscription, connexion JWT, rôles USER et ADMIN, CRUD de documents, administration.
- Insister sur le périmètre strictement local et les données fictives.
- Annoncer que les corrections ne sont pas encore appliquées : ce rendu est la phase d'audit.

## Transition
« Voici comment l'application est architecturée. »
-->

---
title: Architecture
---

<section class="arch-slide">
  <div class="arch-heading">
    <p class="eyebrow">Architecture</p>
    <span class="editorial-note">Docker Compose · données fictives · local uniquement</span>
  </div>
  <h1>Un flux simple, trois zones de confiance.</h1>
  <div class="arch-diagram">
    <div class="arch-col client">
      <div class="arch-col-title">Poste d'audit · Kali</div>
      <div class="arch-box"><strong>Navigateur</strong>Interface HTML / CSS / JS</div>
      <div class="arch-box accent"><strong>Burp Suite</strong>Proxy HTTP · Repeater</div>
      <div class="arch-box"><strong>sqlmap</strong>Confirmation de l'injection SQL</div>
    </div>
    <div class="arch-link">
      <div class="line"></div>
      <span>HTTP :8081<br />JSON · JWT</span>
    </div>
    <div class="arch-app">
      <div class="arch-app-head">
        <strong>Application SecureDocs — Spring Boot 3.4</strong>
        <span>conteneur app · port 8080 → 8081</span>
      </div>
      <div class="arch-box accent" style="margin-top: 8px">
        <strong>Spring Security · JwtAuthFilter</strong>
        Authentification par jeton Bearer JWT
      </div>
      <div class="arch-down"></div>
      <div class="arch-controllers">
        <div class="arch-box compact"><strong>Auth</strong><code>/api/auth</code><br />register · login</div>
        <div class="arch-box compact"><strong>Document</strong><code>/api/documents</code><br />CRUD · recherche</div>
        <div class="arch-box compact"><strong>Admin</strong><code>/api/admin</code><br />users</div>
      </div>
      <div class="arch-down"></div>
      <div class="arch-box">
        <strong>Repositories Spring Data JPA · Hibernate</strong>
        Accès aux entités User et Document
      </div>
    </div>
    <div class="arch-link">
      <div class="line"></div>
      <span>JDBC<br />:5432</span>
    </div>
    <div class="arch-col db">
      <div class="arch-col-title">Base de données</div>
      <div class="arch-box accent" style="flex: 1">
        <strong>PostgreSQL 16</strong>
        Conteneur db<br /><br />
        users<br />
        documents<br />
        <span style="font-size: 11.5px">owner_id → users.id</span>
      </div>
    </div>
  </div>
  <div class="arch-legend">
    <span><span class="dot"></span><strong>Frontière HTTP</strong> — entrées JSON, paramètres, jeton</span>
    <span><span class="dot"></span><strong>Frontière données</strong> — requêtes SQL</span>
    <span><span class="dot"></span><strong>Interface</strong> — rendu des documents</span>
  </div>
</section>

<!--
## Objectif
Montrer une architecture volontairement simple et identifier les points où les contrôles de sécurité doivent s'appliquer.

## Durée conseillée — 45 s
- Décrire le flux : navigateur et outils d'audit → API REST → PostgreSQL.
- Nommer les trois contrôleurs : AuthController, DocumentController, AdminController.
- Insister sur les deux frontières : la requête HTTP entrante (à valider et autoriser) et la sortie vers l'interface (à encoder).
- Ne pas détailler les faiblesses ici : elles arrivent dans les diapositives suivantes.

## Transition
« Avant de chercher les failles, posons les menaces. »
-->

---
title: Modélisation des menaces
---

<section class="threat-slide">
  <p class="eyebrow">Modélisation des menaces · STRIDE</p>
  <h1>Cinq scénarios, une même surface : l'API.</h1>
  <div class="threat-grid">
    <div class="threat-card hot">
      <strong>Usurpation</strong>
      <p>Un compte non administrateur atteint les fonctions d'administration ; un rôle <code>ADMIN</code> est auto-attribué à l'inscription.</p>
    </div>
    <div class="threat-card hot">
      <strong>Altération</strong>
      <p>Un utilisateur modifie ou supprime le document d'un autre compte ; une requête SQL est détournée par le paramètre de recherche.</p>
    </div>
    <div class="threat-card hot">
      <strong>Divulgation</strong>
      <p>Lecture de documents d'autres comptes, extraction de données PostgreSQL, exécution de script chez la victime.</p>
    </div>
    <div class="threat-card hot">
      <strong>Élévation de privilèges</strong>
      <p>Création d'un compte <code>ADMIN</code> sans authentification, puis accès aux endpoints réservés.</p>
    </div>
    <div class="threat-card">
      <strong>Déni de service</strong>
      <p>Requêtes SQL coûteuses déclenchées via le paramètre de recherche (fonctions temporelles).</p>
    </div>
    <div class="threat-card">
      <strong>Traçabilité</strong>
      <p>Non évaluée dans ce premier périmètre : les cinq scénarios retenus portent sur le contrôle d'accès et les entrées.</p>
    </div>
  </div>
  <div class="threat-bottom">
    <strong>Actifs sensibles</strong>
    <span>Documents confidentiels</span>
    <span>· Comptes et rôles</span>
    <span>· Jetons JWT</span>
    <span>· Fonctions d'administration</span>
  </div>
</section>

<!--
## Objectif
Montrer que les cinq vulnérabilités ne sont pas des accidents isolés mais des menaces identifiées sur des actifs précis.

## Durée conseillée — 40 s
- Parcourir STRIDE sans lire chaque carte mot à mot.
- Relier chaque menace aux cinq scénarios prioritaires : IDOR, escalade verticale, mass assignment, injection SQL, XSS stockée.
- Préciser que la traçabilité n'est pas évaluée dans ce périmètre.
- Les actifs sensibles sont les documents, les comptes, les jetons et les fonctions d'administration.

## Transition
« Voici la démarche et les outils utilisés pour confirmer ces scénarios. »
-->

---
title: Démarche d'audit
---

<section class="audit-slide">
  <p class="eyebrow">Démarche d'audit</p>
  <h1>Boîte grise, outils standards,<br /><span class="blue">preuves reproductibles.</span></h1>
  <div class="audit-steps">
    <div class="audit-step">
      <div class="audit-num">1</div>
      <strong>Lire le code et les flux</strong>
      <p>Contrôleurs, règles Spring Security, modèle de données, endpoints et rôles attendus.</p>
    </div>
    <div class="audit-step">
      <div class="audit-num">2</div>
      <strong>Intercepter et rejouer</strong>
      <p>Burp Suite : HTTP history, Repeater, modification du jeton, de l'URL et du corps JSON.</p>
    </div>
    <div class="audit-step">
      <div class="audit-num">3</div>
      <strong>Confirmer et qualifier</strong>
      <p>sqlmap pour l'injection SQL, navigateur pour la XSS, puis gravité, impact et correction proposée.</p>
    </div>
  </div>
  <div class="audit-scope">
    <strong>Scénarios testés</strong>
    <span class="scope-chip">IDOR / BOLA</span>
    <span class="scope-chip">Escalade verticale</span>
    <span class="scope-chip">Mass assignment</span>
    <span class="scope-chip">Injection SQL</span>
    <span class="scope-chip">XSS stockée</span>
  </div>
  <p class="audit-limit">
    <strong>Périmètre :</strong> application locale, comptes et documents fictifs. ZAP, Semgrep et Schemathesis ne sont pas exécutés dans cette phase ; aucune correction n'est encore appliquée.
  </p>
</section>

<!--
## Objectif
Expliquer une méthodologie simple et reproductible, sans surcharger l'audience d'outils.

## Durée conseillée — 35 s
- Approche boîte grise : le code est connu, mais chaque faille est confirmée par une requête réelle.
- Burp Suite sert à intercepter et rejouer les requêtes authentifiées avec le jeton d'Alice.
- sqlmap confirme l'injection SQL détectée dans le paramètre de recherche.
- Rappeler le périmètre : cinq scénarios, environnement local, aucune correction encore appliquée.

## Transition
« Premier scénario : Alice lit les documents des autres. »
-->

---
title: VULN-01 — IDOR / BOLA
---

<section class="finding-slide">
  <div class="finding-top">
    <p class="eyebrow">VULN-01 · Contrôle d'accès horizontal</p>
    <div class="finding-chips">
      <span class="chip blue">API1:2023 · BOLA</span>
      <span class="chip high">Gravité élevée</span>
    </div>
  </div>
  <h1>Alice lit les documents de Bob et de l'administrateur.</h1>
  <div class="finding-grid">
    <div class="finding-left">
      <h2>Constat</h2>
      <p>Le document est chargé par son identifiant sans vérifier son propriétaire. Avec le jeton d'Alice, <code>GET /api/documents/3</code> renvoie le document de Bob et <code>GET /api/documents/4</code> celui de l'admin.</p>
      <h2>Impact</h2>
      <p>Lecture de tous les documents. Le code montre que la modification et la suppression ne vérifient pas davantage la propriété.</p>
      <h2>Correction proposée</h2>
      <p>Filtrer par propriétaire dans la couche service et renvoyer 404 ou 403 pour un document non détenu.</p>
    </div>
    <div class="finding-right">
      <figure class="finding-figure">
        <img src="/evidence/3.png" alt="Burp Repeater : Alice obtient le document 3 de Bob avec un HTTP 200." />
      </figure>
      <p class="finding-caption">Capture 3 — <code>GET /api/documents/3</code> avec le jeton d'Alice : HTTP 200, document de Bob. La capture 4 montre le même accès sur le document de l'administrateur.</p>
    </div>
  </div>
</section>

<!--
## Objectif
Démontrer l'IDOR/BOLA à partir de la capture Burp et expliquer la correction attendue.

## Durée conseillée — 50 s
- Montrer la requête GET /api/documents/3 et la réponse 200 avec le document de Bob.
- Mentionner la capture 4 dans le rapport : le document 4 appartient à l'administrateur et reste accessible avec le jeton d'Alice.
- Expliquer que l'identifiant est contrôlé par le client, mais que la vérification de propriété doit être faite côté serveur.
- Correction : requête filtrée par propriétaire et réponse 403 ou 404 sinon.

## Transition
« Deuxième scénario : Alice atteint les fonctions d'administration. »
-->

---
title: VULN-02 — Escalade verticale
---

<section class="finding-slide">
  <div class="finding-top">
    <p class="eyebrow">VULN-02 · Contrôle d'accès vertical</p>
    <div class="finding-chips">
      <span class="chip blue">API5:2023 · BFLA</span>
      <span class="chip high">Gravité élevée</span>
    </div>
  </div>
  <h1>Alice accède aux fonctions d'administration.</h1>
  <div class="finding-grid">
    <div class="finding-left">
      <h2>Constat</h2>
      <p>Les routes <code>/api/admin/**</code> exigent seulement d'être authentifié. Avec son jeton <code>USER</code>, Alice obtient la liste complète des comptes.</p>
      <h2>Impact</h2>
      <p>Divulgation des comptes et rupture de la séparation des rôles. Le préfixe admin expose aussi la suppression de comptes.</p>
      <h2>Correction proposée</h2>
      <p>Exiger <code>hasRole("ADMIN")</code> dans la chaîne de sécurité et <code>@PreAuthorize</code> sur les contrôleurs.</p>
    </div>
    <div class="finding-right">
      <figure class="finding-figure">
        <img src="/evidence/5.png" alt="Burp Repeater : Alice, USER, obtient HTTP 200 sur /api/admin/users." />
      </figure>
      <p class="finding-caption">Capture 5 — <code>GET /api/admin/users</code> avec le jeton d'Alice (USER) : HTTP 200 et liste des comptes.</p>
    </div>
  </div>
</section>

<!--
## Objectif
Montrer qu'une authentification valide ne suffit pas : il faut aussi vérifier la fonction autorisée.

## Durée conseillée — 45 s
- Requête GET /api/admin/users avec le jeton d'Alice.
- Réponse 200 et liste des comptes : Alice est USER, pas ADMIN.
- Expliquer BFLA (Broken Function Level Authorization) et l'escalade verticale.
- Correction : hasRole("ADMIN") au niveau de la chaîne de filtres et @PreAuthorize sur les contrôleurs.

## Transition
« Le scénario suivant est plus direct encore : il crée un compte administrateur. »
-->

---
title: VULN-03 — Mass assignment
---

<section class="finding-slide">
  <div class="finding-top">
    <p class="eyebrow">VULN-03 · Affectation massive</p>
    <div class="finding-chips">
      <span class="chip blue">API6:2023 · Mass Assignment</span>
      <span class="chip critical">Gravité critique</span>
    </div>
  </div>
  <h1>Un visiteur se crée un compte administrateur.</h1>
  <div class="finding-grid">
    <div class="finding-left">
      <h2>Constat</h2>
      <p>L'inscription accepte un champ <code>role</code> et l'applique au compte créé. Un visiteur non authentifié obtient un rôle <code>ADMIN</code>.</p>
      <div class="finding-payload">POST /api/auth/register<br />{"username":"eve","password":"x","email":"e@e.test","role":"ADMIN"}</div>
      <h2>Impact</h2>
      <p>Contournement complet du modèle de rôles, sans aucun privilège préalable.</p>
      <h2>Correction proposée</h2>
      <p>DTO sans champ rôle, rôle <code>USER</code> fixé côté serveur.</p>
    </div>
    <div class="finding-right">
      <figure class="finding-figure">
        <img src="/evidence/6.png" alt="Burp Repeater : inscription de eve avec le rôle ADMIN, réponse HTTP 201." />
      </figure>
      <p class="finding-caption">Capture 6 — <code>POST /api/auth/register</code> avec <code>role=ADMIN</code> : HTTP 201 et compte créé avec le rôle admin.</p>
    </div>
  </div>
</section>

<!--
## Objectif
Démontrer qu'un champ non prévu dans le formulaire légitime suffit à obtenir les privilèges d'administration.

## Durée conseillée — 45 s
- Montrer le corps JSON envoyé dans Repeater avec "role":"ADMIN".
- Réponse 201 : le compte eve est créé avec le rôle ADMIN.
- Insister sur le fait que l'attaquant n'a aucun compte ni jeton au départ.
- Correction : le DTO d'inscription ne doit pas contenir le rôle ; le serveur force Role.USER.

## Transition
« Après les contrôles d'accès, passons aux entrées : la recherche de documents. »
-->

---
title: VULN-04 — Injection SQL
---

<section class="finding-slide">
  <div class="finding-top">
    <p class="eyebrow">VULN-04 · Injection SQL</p>
    <div class="finding-chips">
      <span class="chip blue">A03 · Injection</span>
      <span class="chip critical">Gravité critique</span>
    </div>
  </div>
  <h1>La recherche transforme une entrée en requête.</h1>
  <div class="finding-grid">
    <div class="finding-left">
      <h2>Constat</h2>
      <p>Le paramètre <code>q</code> est concaténé dans une requête SQL native. sqlmap confirme l'injection sur PostgreSQL.</p>
      <div class="finding-payload">"SELECT * FROM documents WHERE title LIKE '%" + q + "%' OR content LIKE '%" + q + "%'"</div>
      <h2>Impact</h2>
      <p>Lecture et manipulation de données arbitraires : booléen à l'aveugle, erreurs, requêtes empilées et temporelles.</p>
      <h2>Correction proposée</h2>
      <p>Requête paramétrée (<code>:q</code>) via Spring Data JPA, sans concaténation.</p>
    </div>
    <div class="finding-right">
      <figure class="finding-figure">
        <img src="/evidence/7.png" alt="Sortie sqlmap : paramètre q injectable sur PostgreSQL, quatre techniques détectées." />
      </figure>
      <p class="finding-caption">Capture 7 — sqlmap identifie le paramètre GET <code>q</code> comme injectable sur PostgreSQL (34 requêtes HTTP, quatre techniques).</p>
    </div>
  </div>
</section>

<!--
## Objectif
Montrer que la recherche, fonctionnalité anodine, permet d'extraire des données de toute la base.

## Durée conseillée — 50 s
- Montrer la construction SQL par concaténation dans DocumentController.
- Lire la sortie sqlmap : paramètre q, SGBD PostgreSQL, techniques booléenne, erreur, requêtes empilées, temporelle.
- Expliquer l'impact : accès à toutes les données, pas seulement aux documents d'Alice.
- Correction : requête paramétrée avec :q et validation du paramètre.

## Transition
« Dernier scénario : le contenu d'un document s'exécute dans le navigateur. »
-->

---
title: VULN-05 — XSS stockée
---

<section class="finding-slide">
  <div class="finding-top">
    <p class="eyebrow">VULN-05 · Cross-Site Scripting stocké</p>
    <div class="finding-chips">
      <span class="chip blue">A03 · Injection</span>
      <span class="chip high">Gravité élevée</span>
    </div>
  </div>
  <h1>Un titre de document exécute du JavaScript.</h1>
  <div class="finding-grid">
    <div class="finding-left">
      <h2>Constat</h2>
      <p>Le titre et le contenu sont insérés dans le DOM via <code>innerHTML</code>. Un titre contenant un gestionnaire d'événement s'exécute à l'affichage de la liste.</p>
      <div class="finding-payload">&lt;img src=x onerror=alert(document.domain)&gt;</div>
      <h2>Impact</h2>
      <p>Script arbitraire dans le navigateur de chaque victime : lecture de données, actions via l'API, vol de session.</p>
      <h2>Correction proposée</h2>
      <p><code>textContent</code> ou échappement contextuel, assainissement si HTML requis, puis CSP.</p>
    </div>
    <div class="finding-right">
      <figure class="finding-figure">
        <img src="/evidence/8.png" alt="Navigateur : boîte de dialogue affichant 10.0.2.2 déclenchée par le titre du document." />
      </figure>
      <p class="finding-caption">Capture 8 — le titre piégé déclenche <code>alert(document.domain)</code> à l'ouverture de la liste des documents.</p>
    </div>
  </div>
</section>

<!--
## Objectif
Démontrer la XSS stockée et son caractère persistant.

## Durée conseillée — 45 s
- Décrire la charge : une balise img avec un gestionnaire onerror dans le titre.
- La charge est enregistrée en base ; elle s'exécute chez chaque utilisateur qui affiche la liste.
- Montrer la capture : la boîte de dialogue affiche le domaine de l'application.
- Impact : exécution de script dans l'origine, au nom de la victime.
- Correction : textContent ou échappement, DOMPurify si HTML nécessaire, CSP.

## Transition
« Récapitulons les cinq résultats. »
-->

---
title: Synthèse
---

<section class="synthesis-slide">
  <p class="eyebrow">Synthèse</p>
  <h1>Cinq vulnérabilités, une même cause : la confiance dans l'entrée.</h1>
  <table>
    <thead>
      <tr>
        <th style="width: 95px">ID</th>
        <th>Vulnérabilité</th>
        <th style="width: 165px">Catégorie OWASP</th>
        <th style="width: 110px">Gravité</th>
        <th style="width: 100px">Preuve</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>VULN-01</strong></td>
        <td>IDOR / BOLA sur les documents</td>
        <td>API1:2023 · A01</td>
        <td><span class="chip high">Élevée</span></td>
        <td>Captures 3–4</td>
      </tr>
      <tr>
        <td><strong>VULN-02</strong></td>
        <td>Escalade verticale vers l'administration</td>
        <td>API5:2023 · A01</td>
        <td><span class="chip high">Élevée</span></td>
        <td>Capture 5</td>
      </tr>
      <tr>
        <td><strong>VULN-03</strong></td>
        <td>Mass assignment du rôle <code>ADMIN</code></td>
        <td>API6:2023 · A01</td>
        <td><span class="chip critical">Critique</span></td>
        <td>Capture 6</td>
      </tr>
      <tr>
        <td><strong>VULN-04</strong></td>
        <td>Injection SQL dans la recherche</td>
        <td>A03 · API8:2023</td>
        <td><span class="chip critical">Critique</span></td>
        <td>Capture 7</td>
      </tr>
      <tr>
        <td><strong>VULN-05</strong></td>
        <td>XSS stockée dans l'interface</td>
        <td>A03</td>
        <td><span class="chip high">Élevée</span></td>
        <td>Capture 8</td>
      </tr>
    </tbody>
  </table>
  <p class="table-note">
    <strong>Chaîne la plus directe :</strong> VULN-03 crée un compte ADMIN sans authentification ; VULN-02 donne accès aux fonctions d'administration ; VULN-01 expose les documents de tous les comptes.
  </p>
</section>

<!--
## Objectif
Donner une vue d'ensemble des cinq résultats et souligner la combinaison des vulnérabilités.

## Durée conseillée — 40 s
- Lire les cinq lignes rapidement.
- Insister sur VULN-03 et VULN-04, de gravité critique.
- Montrer la chaîne : mass assignment → compte admin → accès admin ; IDOR → documents de tous.
- Préciser qu'aucune correction n'est encore implémentée.

## Transition
« Face à ces écarts, voici la lecture ASVS. »
-->

---
title: Matrice ASVS
---

<section class="asvs-slide">
  <p class="eyebrow">Conformité · OWASP ASVS 4.0.3</p>
  <h1>Dix exigences évaluées, dix écarts.</h1>
  <table>
    <thead>
      <tr>
        <th style="width: 70px">ASVS</th>
        <th>Exigence (résumé)</th>
        <th style="width: 150px">Résultat</th>
        <th style="width: 120px">Référence</th>
      </tr>
    </thead>
    <tbody>
      <tr><td>4.1.1</td><td>Contrôle d'accès appliqué dans une couche de service de confiance</td><td><span class="chip critical">Non conforme</span></td><td>VULN-01, 02</td></tr>
      <tr><td>4.1.2</td><td>Attributs de contrôle d'accès non manipulables par l'utilisateur</td><td><span class="chip critical">Non conforme</span></td><td>VULN-03</td></tr>
      <tr><td>4.1.3</td><td>Principe du moindre privilège</td><td><span class="chip critical">Non conforme</span></td><td>VULN-02</td></tr>
      <tr><td>4.2.1</td><td>Protection contre les IDOR sur les opérations CRUD</td><td><span class="chip critical">Non conforme</span></td><td>VULN-01</td></tr>
      <tr><td>5.1.2</td><td>Protection contre les attaques d'affectation massive</td><td><span class="chip critical">Non conforme</span></td><td>VULN-03</td></tr>
      <tr><td>5.1.3</td><td>Validation positive de toutes les entrées</td><td><span class="chip critical">Non conforme</span></td><td>VULN-03, 04</td></tr>
      <tr><td>5.1.4</td><td>Données structurées typées et validées contre un schéma</td><td><span class="chip critical">Non conforme</span></td><td>VULN-03, 04</td></tr>
      <tr><td>5.3.3</td><td>Échappement contextuel des sorties contre les XSS</td><td><span class="chip critical">Non conforme</span></td><td>VULN-05</td></tr>
      <tr><td>5.3.4</td><td>Requêtes SQL paramétrées</td><td><span class="chip critical">Non conforme</span></td><td>VULN-04</td></tr>
      <tr><td>14.4.3</td><td>En-tête Content-Security-Policy présent</td><td><span class="chip critical">Non conforme</span></td><td>VULN-05</td></tr>
    </tbody>
  </table>
  <p class="table-note">Matrice complète et preuves associées dans le rapport, section 7.</p>
</section>

<!--
## Objectif
Relier chaque vulnérabilité à des exigences vérifiables de l'OWASP ASVS.

## Durée conseillée — 40 s
- Ne pas lire les dix lignes : donner les familles : contrôle d'accès (4.1.x, 4.2.1), validation et affectation massive (5.1.x), injection et XSS (5.3.x), en-tête CSP (14.4.3).
- Toutes les exigences évaluées sont non conformes dans la version auditée.
- La matrice complète figure dans le rapport.

## Transition
« Voici les corrections proposées pour chaque écart. »
-->

---
title: Corrections proposées
---

<section class="fixes-slide">
  <p class="eyebrow">Corrections proposées</p>
  <h1>Cinq corrections ciblées, vérifiables.</h1>
  <div class="fix-grid">
    <div class="fix-card">
      <div class="fix-head"><span class="fix-num">01</span><strong>Contrôle de propriété</strong></div>
      <p>Filtrer chaque accès par propriétaire dans la couche service.</p>
      <div class="fix-code">findByIdAndOwnerUsername(id, user) → 404 si absent</div>
    </div>
    <div class="fix-card">
      <div class="fix-head"><span class="fix-num">02</span><strong>Rôle admin exigé</strong></div>
      <p>Déclarer la règle dans la chaîne de sécurité et sur le contrôleur.</p>
      <div class="fix-code">.requestMatchers("/api/admin/**").hasRole("ADMIN")<br />@PreAuthorize("hasRole('ADMIN')")</div>
    </div>
    <div class="fix-card">
      <div class="fix-head"><span class="fix-num">03</span><strong>DTO sans rôle</strong></div>
      <p>Le client ne choisit jamais son rôle ; le serveur impose USER.</p>
      <div class="fix-code">RegisterRequest(username, email, password)<br />user.setRole(Role.USER)</div>
    </div>
    <div class="fix-card">
      <div class="fix-head"><span class="fix-num">04</span><strong>Recherche paramétrée</strong></div>
      <p>Supprimer la concaténation SQL et lier le paramètre.</p>
      <div class="fix-code">WHERE title ILIKE CONCAT('%', :q, '%')</div>
    </div>
    <div class="fix-card wide">
      <div class="fix-head"><span class="fix-num">05</span><strong>Encodage des sorties</strong></div>
      <p>Construire le DOM avec <code>textContent</code>, assainir si du HTML est nécessaire, puis ajouter une CSP.</p>
      <div class="fix-code">titleEl.textContent = doc.title;&nbsp;&nbsp;contentEl.textContent = doc.content;</div>
    </div>
  </div>
  <p class="fix-note">Aucune correction n'est encore appliquée : chaque mesure est associée à un test de validation dans le rapport.</p>
</section>

<!--
## Objectif
Montrer que chaque vulnérabilité a une correction précise et peu coûteuse.

## Durée conseillée — 50 s
- Contrôle de propriété : la requête est filtrée par propriétaire, sinon 404/403.
- Rôle admin : hasRole("ADMIN") et @PreAuthorize, refus par défaut.
- Mass assignment : DTO sans rôle, rôle forcé à USER.
- Injection SQL : requête paramétrée avec :q.
- XSS : textContent, assainissement si nécessaire, CSP.
- Ces corrections ne sont pas encore appliquées ; chacune est testable avec le scénario correspondant.

## Transition
« Ce qu'il reste à faire pour valider la sécurisation. »
-->

---
title: Conclusion
---

<section class="next-slide">
  <p class="eyebrow">Conclusion et prochaines étapes</p>
  <h1>Corriger, rejouer, comparer.</h1>
  <div class="next-steps">
    <div class="next-step">
      <span class="fix-num">01</span>
      <strong>Implémenter</strong>
      <p>Appliquer les cinq corrections dans le code et ajouter des tests automatisés pour chaque scénario.</p>
    </div>
    <div class="next-step">
      <span class="fix-num">02</span>
      <strong>Rejouer</strong>
      <p>Relancer les mêmes requêtes Burp Suite et sqlmap, puis capturer les réponses « après ».</p>
    </div>
    <div class="next-step">
      <span class="fix-num">03</span>
      <strong>Comparer</strong>
      <p>Mettre à jour le tableau avant/après et la matrice ASVS, puis vérifier l'absence de régression.</p>
    </div>
  </div>
  <p class="closing-statement">Objectif : 0 vulnérabilité confirmée sur les 5 scénarios.</p>
</section>

<!--
## Objectif
Terminer sur une feuille de route claire et vérifiable.

## Durée conseillée — 30 s
- L'audit est terminé : cinq vulnérabilités sont confirmées et documentées.
- La phase suivante est l'implémentation des corrections, puis le rejeu exact des cinq scénarios.
- La comparaison avant/après et la mise à jour ASVS constituent la preuve de la sécurisation.

## Transition
« Merci de votre attention ; nous sommes prêts pour vos questions. »
-->

---
title: Questions
---

<section class="questions-slide">
  <p class="eyebrow">Projet 1 · Sécurité des applications</p>
  <h1>Questions</h1>
  <p>Abdellatif Machnaoui &amp; Belagraa Zakariyae — ENSET Mohammedia</p>
</section>

<!--
## Objectif
Ouvrir la discussion.

## Durée conseillée — variable
- Répondre en priorité sur les cinq vulnérabilités démontrées, les preuves et les corrections proposées.
- Rappeler si nécessaire les limites : tests locaux, données fictives, corrections non encore implémentées.
-->
