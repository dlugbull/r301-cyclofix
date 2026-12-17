const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const ErreurHttp = require('../utils/erreur-http');

async function verifierSession(req, res, next) {
    const [type, bearerToken, ...extra] = (req.get('Authorization') || '').split(' ');
    let cookieToken;
    for (const cookie of (req.get('Cookie') || '').split(';')) {
        const [name, ...value] = cookie.trim().split('=');
        if (name === 'cyclofix_session') {
            cookieToken = value.join('=');
            break;
        }
    }
    const token = type === 'Bearer' && bearerToken && extra.length === 0
        ? bearerToken
        : cookieToken;
    if (!token) {
        return next(new ErreurHttp(401, 'NON_AUTHENTIFIE', 'Une session valide est requise.'));
    }

    try {
        const claims = jwt.verify(token, process.env.JWT_SECRET, {algorithms: ['HS256']});
        if (!Number.isInteger(claims.userId) || typeof claims.jti !== 'string') {
            return next(new ErreurHttp(401, 'NON_AUTHENTIFIE', 'Une session valide est requise.'));
        }
        const {rows} = await pool.query(
            `SELECT id FROM AuthSessions
             WHERE id = $1 AND client_id = $2 AND expires_at > NOW()`,
            [claims.jti, claims.userId]
        );
        if (!rows.length) {
            return next(new ErreurHttp(401, 'NON_AUTHENTIFIE', 'La session a expiré ou a été fermée.'));
        }
        req.auth = {userId: claims.userId, jti: claims.jti};
        return next();
    } catch (err) {
        if (err instanceof ErreurHttp) return next(err);
        if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
            return next(new ErreurHttp(401, 'NON_AUTHENTIFIE', 'Une session valide est requise.'));
        }
        return next(err);
    }
}

module.exports = verifierSession;
