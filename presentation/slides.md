---
theme: default
title: SecureDocs · Audit offensif et sécurisation
titleTemplate: '%s'
info: |
  Projet 1 — Sécurité des applications — ENSET Mohammedia.
  Audit offensif de SecureDocs : IDOR, escalade de privilèges, mass assignment, injection SQL et XSS stockée.
  Présentation Slidev en français.
author: Abdellatif Machnaoui & Belagraa Zakariyae
favicon: /favicon.svg
duration: 6min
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
  <p class="cover-vision">Cinq vulnérabilités : description, exploitation et mitigation.</p>
  <div class="cover-team">
    <span class="team-name">ENSET Mohammedia</span>
    <span>Abdellatif Machnaoui &amp; Belagraa Zakariyae</span>
  </div>
</section>

<!--
## Objectif
Présenter le périmètre : cinq vulnérabilités confirmées sur l'application SecureDocs.

## Durée conseillée — 20 s
- Annoncer les cinq vulnérabilités étudiées : IDOR/BOLA, escalade verticale, mass assignment, injection SQL et XSS stockée.
- Pour chacune : description, exploitation avec preuve, mitigation proposée.
-->

---
title: IDOR / BOLA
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
      <h2>Description</h2>
      <p>Le document est chargé par son identifiant sans vérifier son propriétaire. Tout utilisateur authentifié peut lire, modifier ou supprimer le document d'un autre compte.</p>
      <h2>Exploitation</h2>
      <p>Jeton d'Alice (<code>USER</code>) dans Burp Repeater : <code>GET /api/documents/3</code> renvoie le document de Bob, <code>GET /api/documents/4</code> celui de l'admin, avec un HTTP 200.</p>
      <h2>Mitigation</h2>
      <p>Vérifier la propriété dans la couche service à partir de l'identité authentifiée, retourner 404 ou 403 pour un document non détenu et réserver l'accès admin à une règle explicite.</p>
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
## Description
Le contrôleur charge le document par son identifiant sans contrôle de propriétaire (IDOR/BOLA).

## Exploitation
Avec le jeton d'Alice, GET /api/documents/3 renvoie le document de Bob et GET /api/documents/4 celui de l'administrateur (captures 3 et 4).

## Mitigation
Filtrer par propriétaire dans la couche service et renvoyer 404 ou 403 pour un objet non détenu.
-->

---
title: Escalade de privilèges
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
      <h2>Description</h2>
      <p>Les routes <code>/api/admin/**</code> exigent seulement d'être authentifié, sans vérifier le rôle. Un compte <code>USER</code> peut lister, consulter ou supprimer les comptes.</p>
      <h2>Exploitation</h2>
      <p>Avec le jeton d'Alice (<code>USER</code>), <code>GET /api/admin/users</code> dans Burp Repeater renvoie HTTP 200 et la liste complète des comptes, y compris celui de l'administrateur.</p>
      <h2>Mitigation</h2>
      <p>Exiger le rôle <code>ADMIN</code> dans la chaîne de sécurité et sur les contrôleurs : <code>hasRole("ADMIN")</code> et <code>@PreAuthorize("hasRole('ADMIN')")</code>, avec refus par défaut.</p>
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
## Description
Les endpoints d'administration ne vérifient pas le rôle : l'authentification suffit.

## Exploitation
Avec le jeton d'Alice (USER), GET /api/admin/users renvoie HTTP 200 et la liste de tous les comptes (capture 5).

## Mitigation
hasRole("ADMIN") dans la chaîne de sécurité, @PreAuthorize sur les contrôleurs et refus par défaut.
-->

---
title: Mass assignment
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
      <h2>Description</h2>
      <p>L'inscription accepte un champ <code>role</code> et l'applique au compte créé. Le rôle est choisi par le client au lieu d'être imposé par le serveur.</p>
      <h2>Exploitation</h2>
      <p><code>POST /api/auth/register</code> sans jeton, avec un champ <code>"role":"ADMIN"</code>, renvoie HTTP 201 et crée le compte <code>eve</code> avec le rôle administrateur.</p>
      <div class="finding-payload">{"username":"eve","password":"x","email":"e@e.test","role":"ADMIN"}</div>
      <h2>Mitigation</h2>
      <p>DTO d'inscription sans champ rôle, rôle <code>USER</code> fixé côté serveur et validation stricte des entrées.</p>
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
## Description
Le corps de la requête d'inscription accepte un champ role qui est appliqué au compte.

## Exploitation
Un visiteur sans jeton envoie "role":"ADMIN" dans POST /api/auth/register et obtient HTTP 201 avec un compte administrateur (capture 6).

## Mitigation
Supprimer le rôle du DTO d'inscription, forcer Role.USER côté serveur et valider les entrées.
-->

---
title: Injection SQL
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
      <h2>Description</h2>
      <p>Le paramètre <code>q</code> est concaténé dans une requête SQL native. Une valeur forgée modifie la structure de la requête de recherche.</p>
      <h2>Exploitation</h2>
      <p>sqlmap sur <code>GET /api/documents/search?q=test</code> avec le jeton d'Alice identifie <code>q</code> comme injectable sur PostgreSQL : booléen, erreur, requêtes empilées et temporel (34 requêtes HTTP).</p>
      <div class="finding-payload">title LIKE '%" + q + "%' OR content LIKE '%" + q + "%'</div>
      <h2>Mitigation</h2>
      <p>Requête paramétrée avec <code>:q</code> via Spring Data JPA, validation positive du paramètre et privilèges minimaux pour la base.</p>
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
## Description
La valeur de q est concaténée dans une requête SQL native (LIKE).

## Exploitation
sqlmap confirme l'injection sur PostgreSQL avec quatre techniques et 34 requêtes HTTP (capture 7).

## Mitigation
Requête paramétrée (:q) avec Spring Data JPA, validation du paramètre et compte base à privilèges minimaux.
-->

---
title: XSS stockée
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
      <h2>Description</h2>
      <p>Le titre et le contenu sont insérés dans le DOM via <code>innerHTML</code> sans encodage. Toute balise HTML enregistrée est interprétée à l'affichage.</p>
      <h2>Exploitation</h2>
      <p>Un document est créé avec un titre piégé, puis la liste est ouverte : le gestionnaire <code>onerror</code> exécute <code>alert(document.domain)</code> dans le navigateur.</p>
      <div class="finding-payload">&lt;img src=x onerror=alert(document.domain)&gt;</div>
      <h2>Mitigation</h2>
      <p>Utiliser <code>textContent</code> ou un échappement contextuel, assainir avec DOMPurify si du HTML est requis, puis ajouter une politique CSP.</p>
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
## Description
Le titre et le contenu sont rendus avec innerHTML sans encodage.

## Exploitation
Un titre contenant <img src=x onerror=alert(document.domain)> déclenche la boîte de dialogue à l'affichage de la liste (capture 8).

## Mitigation
textContent ou échappement contextuel, assainissement DOMPurify si nécessaire, puis CSP.
-->

---
title: Merci
---

<section class="questions-slide">
  <p class="eyebrow">Projet 1 · Sécurité des applications</p>
  <h1>Merci</h1>
  <p>Abdellatif Machnaoui &amp; Belagraa Zakariyae — ENSET Mohammedia</p>
</section>

<!--
## Objectif
Clore la présentation et ouvrir les questions.

## Durée conseillée — variable
- Reprendre si besoin les cinq couples description / exploitation / mitigation.
-->
