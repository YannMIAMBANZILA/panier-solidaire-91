# Déploiement de la recette (PS91-36)

Cible : un VPS en France, Docker Compose, Caddy en frontal pour le HTTPS automatique.

```mermaid
flowchart LR
  U[Navigateur] -- HTTPS 443 --> C[Caddy]
  C -- HTTP interne --> W[web : Next.js :3000]
  W -- /api/v1 réécrit --> A[api : Express :4000]
  A --> D[(PostgreSQL 17)]
  A -- SMTP 587 --> B[Brevo]
```

Seul Caddy écoute sur Internet (ports 80 et 443). L'API et la base restent sur le réseau
Docker interne : aucun port 4000 ni 5432 n'est publié.

## Recette provisoire sur Render

En attendant le choix de l'hébergeur définitif, la recette tourne sur l'offre gratuite de Render, région Francfort (UE) : <https://panier91.onrender.com>. Tout est décrit dans `render.yaml` (Blueprint) : une base PostgreSQL 17, l'API et le site, chacun construit depuis son Dockerfile. Le secret JWT est généré par Render et partagé entre l'API et le site.

- Au premier démarrage, l'API charge les données de démo si la base est vide (`SEED_IF_EMPTY=true`, script `apps/api/docker-entrypoint.sh`). Un redémarrage n'efface donc pas les essais.
- Le site réécrit `/api/v1` vers l'URL publique de l'API (`API_INTERNAL_URL`, lue au build), car l'offre gratuite ne donne pas de réseau privé entrant.
- Limites de l'offre gratuite : mise en veille après 15 minutes sans visite (réveil d'environ une minute) et base supprimée 30 jours après sa création. Passer la base en offre payante avant la soutenance, ou basculer sur le VPS décrit ci-dessous.
- La base n'accepte aucune connexion externe (liste d'IP vide) : seuls les services Render y accèdent.

## Choix et coûts

| Élément | Choix                   | Coût                               | Raison                                                                |
| ------- | ----------------------- | ---------------------------------- | --------------------------------------------------------------------- |
| Serveur | VPS-1 OVHcloud (France) | ≈ 5,39 € TTC/mois, sans engagement | Hébergement en France (RGPD), moins cher qu'un PaaS pour 4 conteneurs |
| Domaine | `.fr` chez OVHcloud     | ≈ 6 € TTC la 1re année             | Domaine français, DNS chez le même fournisseur                        |
| HTTPS   | Caddy + Let's Encrypt   | gratuit                            | Certificat obtenu et renouvelé sans intervention                      |
| E-mails | Brevo (SMTP)            | gratuit jusqu'à 300 e-mails/jour   | Société française, SPF/DKIM guidés                                    |

## 1. Préparer le serveur (une fois)

Sur le VPS (Debian 12 ou Ubuntu 24.04), connecté en SSH avec une clé :

```bash
# Mises à jour et pare-feu : seuls SSH, HTTP et HTTPS sont ouverts
sudo apt update && sudo apt -y upgrade
sudo apt -y install ufw git
sudo ufw allow OpenSSH && sudo ufw allow 80,443/tcp && sudo ufw allow 443/udp && sudo ufw enable

# Docker (script officiel) et droit d'usage pour l'utilisateur courant
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER   # puis se reconnecter

# Connexion SSH par clé uniquement
sudo sed -i 's/^#\?PasswordAuthentication.*/PasswordAuthentication no/' /etc/ssh/sshd_config
sudo systemctl restart ssh
```

## 2. DNS

Dans la zone DNS du domaine, créer :

| Type | Nom   | Valeur    |
| ---- | ----- | --------- |
| A    | `@`   | IP du VPS |
| A    | `www` | IP du VPS |

Caddy ne peut obtenir le certificat qu'une fois ces enregistrements propagés
(vérifier avec `dig +short panier-solidaire-91.fr`).

## 3. Configurer et lancer

```bash
sudo mkdir -p /opt/panier-solidaire-91 && sudo chown $USER /opt/panier-solidaire-91
git clone https://github.com/YannMIAMBANZILA/panier-solidaire-91.git /opt/panier-solidaire-91
cd /opt/panier-solidaire-91

cp deploy/.env.example deploy/.env && chmod 600 deploy/.env
nano deploy/.env   # DOMAIN, POSTGRES_PASSWORD, JWT_SECRET, identifiants SMTP Brevo

docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d --build
```

Les migrations Prisma s'appliquent au démarrage de l'API (`prisma migrate deploy`).
Pour charger les comptes de démonstration destinés au jury :

```bash
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env exec api npx prisma db seed
```

Vérifications :

```bash
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env ps
curl -I https://panier-solidaire-91.fr/connexion          # 200, en-têtes de sécurité
curl https://panier-solidaire-91.fr/api/v1/health         # {"status":"ok",…}
```

## 4. E-mails (Brevo)

1. Créer un compte Brevo, puis **Expéditeurs, domaines et IP dédiées > Domaines > Ajouter un domaine**.
2. Copier dans la zone DNS les enregistrements proposés par Brevo : code de vérification,
   **DKIM** (CNAME ou TXT), **SPF** (`v=spf1 include:spf.brevo.com ~all`) et **DMARC**
   (`_dmarc` TXT `v=DMARC1; p=none; rua=mailto:…`).
3. **SMTP & API > SMTP** : reporter l'identifiant et la clé SMTP dans `SMTP_USER` et `SMTP_PASS`.
4. Redémarrer l'API : `docker compose … up -d api`, puis tester « Mot de passe oublié ».

Sans `SMTP_HOST`, l'API démarre quand même et se contente de journaliser les e-mails
(`docker compose … logs api`).

## 5. Mettre à jour

```bash
cd /opt/panier-solidaire-91
git pull
docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env up -d --build
docker image prune -f
```

## 6. Sauvegardes

`deploy/backup.sh` fait un `pg_dump` compressé et garde 14 jours d'historique :

```bash
sudo crontab -e
# 0 3 * * * /opt/panier-solidaire-91/deploy/backup.sh
```

Restauration :

```bash
gunzip -c /var/backups/panier/AAAA-MM-JJ.sql.gz | \
  docker compose -f deploy/docker-compose.prod.yml --env-file deploy/.env exec -T db \
  sh -c 'psql -U "$POSTGRES_USER" "$POSTGRES_DB"'
```

## Sécurité en production

- Secrets uniquement dans `deploy/.env` (droits 600, jamais versionné) ; l'API refuse de démarrer
  en production avec le secret JWT de développement.
- HTTPS imposé par Caddy (redirection 80 → 443, HSTS) ; cookie de session `Secure`, `HttpOnly`,
  `SameSite=Lax` en production.
- Base et API non exposées ; pare-feu limité à 22, 80 et 443 ; SSH par clé uniquement.
- Conteneurs Node lancés avec l'utilisateur non privilégié `node`.
- La CI construit les images de production et vérifie que l'API et le site répondent
  (job « Images Docker de production »).
