const {timingSafeEqual} = require('crypto');
const ErreurHttp = require('../utils/erreur-http');

function verifierCleComptoir(req, res, next) {
    const [type, cle, ...extra] = (req.get('Authorization') || '').split(' ');
    const cleConfiguree = process.env.JETON_ADMIN;
    const cleRecue = Buffer.from(cle || '');
    const cleAttendue = Buffer.from(cleConfiguree || '');
    const clesIdentiques = cleAttendue.length > 0 &&
        cleRecue.length === cleAttendue.length &&
        timingSafeEqual(cleRecue, cleAttendue);
    if (type !== 'Bearer' || !clesIdentiques || extra.length) {
        return next(new ErreurHttp(401, 'NON_AUTHENTIFIE', 'Une clé comptoir valide est requise.'));
    }
    return next();
}

module.exports = verifierCleComptoir;
