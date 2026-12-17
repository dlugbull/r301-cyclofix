# Cyclo'Fix

Application de comptes clients pour un atelier de réparation de vélos, réalisée avec Node.js, Express, EJS et PostgreSQL.

## Prérequis

- Node.js 22.9 ou plus récent et npm.
- PostgreSQL installé et démarré.
- `psql` et `createdb` accessibles dans le terminal.

## Installation et configuration

Depuis la racine du dépôt :

```bash
cd squelette
npm install
cp .env.example .env
```

Créez deux secrets aléatoires (par exemple avec `openssl rand -hex 32`) et renseignez le fichier `squelette/.env` :

```dotenv
JWT_SECRET=<secret-aleatoire-pour-les-sessions>
JETON_ADMIN=<secret-aleatoire-pour-le-comptoir>
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=<mot-de-passe-postgresql>
PGDATABASE=cyclofix
PORT=3000
```

`JWT_SECRET` signe les sessions client. `JETON_ADMIN` est la clé privée utilisée par Karim pour consulter les codes de récupération. Ne partagez pas ces secrets et ne commitez jamais le fichier `.env`.

Créez ensuite la base puis ses tables :

```bash
createdb -h localhost -p 5432 -U postgres cyclofix
psql -h localhost -p 5432 -U postgres -d cyclofix -f db/init.sql
```

Remplacez `localhost`, `5432` et `postgres` si votre installation PostgreSQL utilise d'autres paramètres. PostgreSQL peut demander le mot de passe configuré pour cet utilisateur.

> **Attention :** `db/init.sql` réinitialise les tables `Clients`, `AuthSessions` et `PasswordResetCodes` avant de les recréer. Ne le relancez pas sur une base contenant des données à conserver.

## Comptes de démonstration

Après la création des tables, depuis le dossier `squelette`, exécutez :

```bash
npm run db:seed
```

Le script ajoute les comptes uniquement s'ils n'existent pas déjà et hache leurs mots de passe avec bcrypt.

| Prénom | Nom | Email | Mot de passe |
|---|---|---|---|
| Paul | Martin | `paul.martin@example.fr` | `CycloFixDemo2026!` |
| Léa | Bernard | `lea.bernard@example.fr` | `VeloDemo2026!` |

Ces comptes sont réservés aux essais locaux. Ne les utilisez pas en production.

## Lancer l'application

Depuis `squelette` :

```bash
npm start
```

En mode développement avec redémarrage automatique :

```bash
npm run dev
```

Ouvrez ensuite :

- Accueil : <http://localhost:3000/>
- Documentation API interactive : <http://localhost:3000/api-docs>

L'application fournit les pages d'inscription, de connexion, du compte client, de changement de mot de passe et de récupération du mot de passe. Les sessions durent deux heures et sont stockées dans PostgreSQL.

### Outil de récupération de Karim

Dans Swagger (`/api-docs`), utilisez **Authorize** et renseignez la valeur de `JETON_ADMIN` pour le schéma `comptoirAuth`. Exécutez ensuite `POST /api/auth/forgotPassword/code` avec l'adresse email du client. L'outil renvoie le code actif et son heure d'expiration.

## Routes API principales

| Méthode | Route | Fonction |
|---|---|---|
| `POST` | `/api/auth/create` | Créer un compte et ouvrir une session |
| `POST` | `/api/auth/login` | Se connecter avec son email |
| `GET` | `/api/auth/me` | Obtenir le profil connecté |
| `GET` | `/api/auth/logout` | Fermer la session courante |
| `PATCH` | `/api/auth/:id/changePassword` | Changer le mot de passe connecté |
| `POST` | `/api/auth/forgotPassword` | Demander un code de récupération |
| `POST` | `/api/auth/forgotPassword/code` | Consulter un code avec la clé comptoir |
| `POST` | `/api/auth/resetPassword` | Réinitialiser le mot de passe avec le code |

Les appels depuis les pages utilisent une cookie de session `HttpOnly`. Pour appeler les routes protégées depuis un client API, transmettez également le jeton retourné par la connexion avec `Authorization: Bearer <jeton>`.

## Membres du groupe

- Damien LUGBULL
- Mattéo BRONNER

## Dates du projet

3 décembre 2026 – 18 décembre 2026
