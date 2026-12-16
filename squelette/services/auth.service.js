const pool = require('../db/pool');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const {randomInt, randomUUID} = require('crypto');
const ErreurHttp = require('../utils/erreur-http')
const HASH_BIDON = bcrypt.hashSync('bidon', 10);

function traduire(err) {
    if (err.code === '23514') return new ErreurHttp(400, 'VALEUR_REFUSEE', `Valeur refusée par la base (${err.constraint}).`);
    if (err.code === '22P02') return new ErreurHttp(400, 'TYPE_INVALIDE', 'Une valeur n’a pas le bon type.');
    return err;
}

function creerJeton(id, jti){
    return jwt.sign({userId: id, jti}, process.env.JWT_SECRET, {expiresIn: '2h', algorithm: 'HS256'})
}


async function trouverParId(id) {
    const {rows} = await pool.query(`SELECT * FROM Clients WHERE id = $1`, [id]);
    return rows[0] || null;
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
    let rows;
    try {
        ({rows} = await pool.query(
            `INSERT INTO Clients (password, nom, prenom, email)
             VALUES ($1, $2, $3, $4)
             RETURNING id`,
             [hashPassword, nom, prenom, email.toLowerCase()]));
    } catch (err) {
        if (err.code === '23505') {
            throw new ErreurHttp(409, 'EMAIL_DEJA_UTILISE', 'Un compte existe déjà avec cet email.');
        }
        throw err;
    }

    if (!rows[0]) throw new ErreurHttp(500, 'ERREUR_CREATION', 'Erreur de création du compte côté serveur');
    return await connecter(email, password);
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
    const {rows} = await pool.query(
        `SELECT id FROM Clients WHERE LOWER(email) = $1`,
        [email]
    );
    if (!rows.length) return;

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    await pool.query(
        `INSERT INTO PasswordResetCodes (client_id, code, expires_at)
         VALUES ($1, $2, NOW() + INTERVAL '15 minutes')
         ON CONFLICT (client_id)
         DO UPDATE SET code = EXCLUDED.code, expires_at = EXCLUDED.expires_at`,
        [rows[0].id, code]
    );
}

module.exports = {trouverParId, connecter, creerCompte, deconnecter, modifierPassword, demanderReinitialisation}