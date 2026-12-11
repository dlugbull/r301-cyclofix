const pool = require('../db/pool');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const ErreurHttp = require('../utils/erreur-http')
const HASH_BIDON = bcrypt.hashSync('bidon', 10);

function traduire(err) {
    if (err.code === '23514') return new ErreurHttp(400, 'VALEUR_REFUSEE', `Valeur refusée par la base (${err.constraint}).`);
    if (err.code === '22P02') return new ErreurHttp(400, 'TYPE_INVALIDE', 'Une valeur n’a pas le bon type.');
    return err;
}

function creerJeton(id){
    return jwt.sign({userId: id}, process.env.JWT_SECRET, {expiresIn: '2h', algorithm: 'HS256'})
}


async function trouverParId(id) {
    const lignes = await pool.query(`SELECT * FROM Clients WHERE id = ?`, [id]);
    return lignes[0] || null;
}

async function connecter(login, password) {
    const lignes = await pool.query(
        `SELECT id, login, password, nom, prenom, email, date_ajout
         FROM Clients
         WHERE login=?`,
         [login]);
    const client = lignes[0];
    const ok = await bcrypt.compare(password || '', client ? client.password: HASH_BIDON);
    if (!client || !ok){
        throw new ErreurHttp(401, 'IDENTIFIANTS_INCORRECTS', 'Identifiants incorrects.');
    }

    return {token: creerJeton(client.id), login: client.login};
}

// CREATE nouveau compte
async function creerCompte(login, password, nom, prenom, email){
    const hashPassword = bcrypt.hash(password, 10);
    const result = await pool.query(
        `INSERT INTO Clients (login, password, nom, prenom, email)
         VALUES (?, ?, ?, ?, ?);`,
         {login, hashPassword, nom, prenom, email});

    if (!await trouverParId(result[0].id)) throw new ErreurHttp(500, 'ERREUR_CREATION', 'Erreur de création du compte côté serveur');
    return await connecter(login, password);

}

module.exports = {trouverParId, connecter, creerCompte}