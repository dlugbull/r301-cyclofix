const pool = require('../db/pool');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const {randomInt, randomUUID} = require('crypto');
const ErreurHttp = require('../utils/erreur-http')
const HASH_BIDON = bcrypt.hashSync('bidon', 10);

function creerJeton(id, jti){
    return jwt.sign({userId: id, jti}, process.env.JWT_SECRET, {expiresIn: '2h', algorithm: 'HS256'})
}


async function obtenirProfil(id) {
    const {rows} = await pool.query(
        `SELECT id, nom, prenom, email, date_ajout
         FROM Clients
         WHERE id = $1`,
        [id]
    );
    if (!rows[0]) throw new ErreurHttp(404, 'CLIENT_INTROUVABLE', 'Compte introuvable.');
    return rows[0];
}

async function connecter(email, password) {
    const {rows} = await pool.query(
        `SELECT id, password, nom, prenom, email, date_ajout
         FROM Clients
         WHERE LOWER(email) = $1`,
         [email.toLowerCase()]);
    const client = rows[0];
    const ok = await bcrypt.compare(password || '', client ? client.password: HASH_BIDON);
    if (!client || !ok){
        throw new ErreurHttp(401, 'IDENTIFIANTS_INCORRECTS', 'Identifiants incorrects.');
    }

    const jti = randomUUID();
    const {rows: sessions} = await pool.query(
        `INSERT INTO AuthSessions (id, client_id, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '2 hours')
         RETURNING id`,
        [jti, client.id]
    );
    if (!sessions.length) throw new ErreurHttp(500, 'ERREUR_SESSION', 'Impossible de créer la session.');
    return {
        token: creerJeton(client.id, jti),
        nom: client.nom,
        prenom: client.prenom,
        email: client.email,
        date_ajout: client.date_ajout
    };
}

// CREATE nouveau compte
async function creerCompte(password, nom, prenom, email){
    const hashPassword = await bcrypt.hash(password, 10);
    const connexion = await pool.connect();
    try {
        await connexion.query('BEGIN');
        const {rows} = await connexion.query(
            `INSERT INTO Clients (password, nom, prenom, email)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
            [hashPassword, nom, prenom, email.toLowerCase()]
        );
        if (!rows[0]) throw new ErreurHttp(500, 'ERREUR_CREATION', 'Erreur de création du compte côté serveur');

        const jti = randomUUID();
        await connexion.query(
            `INSERT INTO AuthSessions (id, client_id, expires_at)
             VALUES ($1, $2, NOW() + INTERVAL '2 hours')`,
            [jti, rows[0].id]
        );
        const token = creerJeton(rows[0].id, jti);
        const profil = await obtenirProfilAvecConnexion(connexion, rows[0].id);
        await connexion.query('COMMIT');
        return {...profil, token};
    } catch (err) {
        await connexion.query('ROLLBACK');
        if (err.code === '23505') {
            throw new ErreurHttp(409, 'EMAIL_DEJA_UTILISE', 'Un compte existe déjà avec cet email.');
        }
        throw err;
    } finally {
        connexion.release();
    }
}

async function obtenirProfilAvecConnexion(connexion, id) {
    const {rows} = await connexion.query(
        `SELECT id, nom, prenom, email, date_ajout
         FROM Clients
         WHERE id = $1`,
        [id]
    );
    if (!rows[0]) throw new ErreurHttp(500, 'ERREUR_CREATION', 'Erreur de création du compte côté serveur');
    return rows[0];
}

async function deconnecter({userId, jti}) {
    await pool.query(
        `DELETE FROM AuthSessions WHERE id = $1 AND client_id = $2`,
        [jti, userId]
    );
}

async function modifierPassword(id, motDePasseActuel, nouveauMotDePasse, sessionId) {
    const connexion = await pool.connect();
    try {
        await connexion.query('BEGIN');
        const {rows} = await connexion.query(
            `SELECT password FROM Clients WHERE id = $1 FOR UPDATE`,
            [id]
        );
        if (!rows[0] || !await bcrypt.compare(motDePasseActuel, rows[0].password)) {
            throw new ErreurHttp(401, 'MOT_DE_PASSE_INCORRECT', 'Le mot de passe actuel est incorrect.');
        }
        const hash = await bcrypt.hash(nouveauMotDePasse, 10);
        await connexion.query(`UPDATE Clients SET password = $1 WHERE id = $2`, [hash, id]);
        await connexion.query(
            `DELETE FROM AuthSessions WHERE client_id = $1 AND id <> $2`,
            [id, sessionId]
        );
        await connexion.query('COMMIT');
    } catch (err) {
        await connexion.query('ROLLBACK');
        throw err;
    } finally {
        connexion.release();
    }
}

async function demanderReinitialisation(email) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await pool.query(
        `INSERT INTO PasswordResetCodes (client_id, code, expires_at)
         SELECT id, $2, NOW() + INTERVAL '15 minutes'
         FROM Clients
         WHERE LOWER(email) = $1
         ON CONFLICT (client_id)
         DO UPDATE SET code = EXCLUDED.code, expires_at = EXCLUDED.expires_at`,
        [email.toLowerCase(), code]
    );
}

async function obtenirCodeReinitialisation(email) {
    const {rows} = await pool.query(
        `SELECT PasswordResetCodes.code, PasswordResetCodes.expires_at
         FROM PasswordResetCodes
         JOIN Clients ON Clients.id = PasswordResetCodes.client_id
         WHERE LOWER(Clients.email) = $1
           AND PasswordResetCodes.expires_at > NOW()`,
        [email.toLowerCase()]
    );
    if (!rows.length) {
        throw new ErreurHttp(404, 'CODE_INDISPONIBLE', 'Aucun code de réinitialisation valide.');
    }
    return {code: rows[0].code, expires_at: rows[0].expires_at};
}

async function reinitialiserMotDePasse(email, code, nouveauMotDePasse) {
    const connexion = await pool.connect();
    try {
        await connexion.query('BEGIN');
        const {rows} = await connexion.query(
            `SELECT PasswordResetCodes.client_id, PasswordResetCodes.code, PasswordResetCodes.expires_at
             FROM PasswordResetCodes
             JOIN Clients ON Clients.id = PasswordResetCodes.client_id
             WHERE LOWER(Clients.email) = $1
             FOR UPDATE OF PasswordResetCodes`,
            [email.toLowerCase()]
        );
        const demande = rows[0];
        if (!demande || demande.code !== code || new Date(demande.expires_at) <= new Date()) {
            throw new ErreurHttp(400, 'CODE_INVALIDE', 'Code de réinitialisation invalide ou expiré.');
        }

        const hash = await bcrypt.hash(nouveauMotDePasse, 10);
        await connexion.query(
            `UPDATE Clients SET password = $1 WHERE id = $2`,
            [hash, demande.client_id]
        );
        await connexion.query(`DELETE FROM AuthSessions WHERE client_id = $1`, [demande.client_id]);
        await connexion.query(`DELETE FROM PasswordResetCodes WHERE client_id = $1`, [demande.client_id]);
        await connexion.query('COMMIT');
    } catch (err) {
        await connexion.query('ROLLBACK');
        throw err;
    } finally {
        connexion.release();
    }
}

module.exports = {
    obtenirProfil,
    connecter,
    creerCompte,
    deconnecter,
    modifierPassword,
    demanderReinitialisation,
    obtenirCodeReinitialisation,
    reinitialiserMotDePasse
}