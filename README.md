# Service de renseignement sur les bonnes affaires

Site personnel d’offres gratuites vérifiées, consultable depuis n’importe quel appareil : abonnements IA, API et jetons gratuits, serveurs gratuits, domaines et hébergement gratuits, licences logicielles authentiques, abonnements gratuits en accès limité, jeux gratuits Steam/Epic et codes d’échange.

## Fonctionnement

- Six rubriques : Nouveautés du jour, Offres majeures, Bientôt expirées, Gratuites à vie, Déjà récupérées, Mes favoris.
- **Choix de langue FR / EN** en haut de page : interface, rubriques, filtres et fiches traduits en anglais.
- Chaque offre est classée par niveau (S/A/B/C) et indique si une carte bancaire est requise, si une vérification d’identité est nécessaire, si le renouvellement est automatique, s’il existe une restriction géographique et si elle est réservée aux nouveaux utilisateurs.
- Les informations non vérifiées sont signalées en rouge ; vérifiez toujours le prix affiché (0 $) sur la page officielle avant de valider une offre.
- Les favoris et les offres marquées « récupérées » sont conservés sur l’appareil de chaque visiteur uniquement.
- Les offres vivent dans `offers.json`, mis à jour automatiquement trois fois par jour après inspection et vérification sur les pages officielles des produits.
- Une section **Certifications gratuites** recense les certificats obtenables gratuitement, sans doublons, avec recherche avancée par catégorie (IA, Sécurité, Infographie, Humanitaire, Marketing, Data…), localisation de l’entreprise délivrante, langue et durée. Chaque fiche indique le titre, une brève description, les langues comprises, la durée moyenne d’obtention, la validité de l’offre et l’entreprise qui la délivre. Les certifications vivent dans `certifications.json` et sont actualisées en même temps que les bonnes affaires, trois fois par jour, à partir de X, des réseaux sociaux, des forums et des sites officiels des organismes délivrants.

## Lancer en local

```bash
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000

## Créateur et confidentialité

Créé par Sikaphouet Emmanuel Juste Kouame — GitHub : [github.com/Juste012](https://github.com/Juste012) — X : [@actuaioff](https://x.com/actuaioff).

À la première visite, une fenêtre demande de cocher « J’ai lu et j’accepte la politique de confidentialité » avant de pouvoir cliquer sur « Accepter » (bouton « Voir plus » pour lire le texte complet) ; l’acceptation est obligatoire et ne peut pas être refusée. En acceptant, l’adresse IP de l’appareil du visiteur est récupérée, ainsi que des statistiques de visite et de clics sur les liens des offres et certifications ; les cookies sont utilisés pour améliorer la qualité du site. La politique de confidentialité complète, avec mentions légales, est intégrée au site, en bas de page.

## Tableau de bord privé

Un service compagnon (`server.js`, sans dépendance) reçoit les statistiques après consentement et sert un tableau de bord complet, accessible uniquement au créateur par mot de passe et non lié depuis le site public : visites, consentements, adresses IP recueillies, clics par bonne affaire et par certificat, cookies du site, navigateurs, événements récents et export CSV. Sur l’hébergement gratuit, les données sont conservées jusqu’au prochain redéploiement.

## Déploiement

Site statique déployé sur Render à partir de ce dépôt : chaque mise à jour sur la branche principale redéploie automatiquement le site. Le service de statistiques `bonnes-affaires-api` (Node, plan gratuit) est décrit dans `render.yaml` avec les variables `ADMIN_USER` et `ADMIN_PASSWORD`. Chaque mise à jour du site fait l’objet d’une release GitHub décrivant les modifications et correctifs apportés.
