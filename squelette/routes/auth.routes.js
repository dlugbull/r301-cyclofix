const express = require('express');
const authController = require('../controllers/auth.controller');
const verifierSession = require('../middlewares/session');
const verifierCleComptoir = require('../middlewares/cle-comptoir');
const router = express.Router();

router.post('/create', authController.creerCompte); // POST /api/auth/create
router.post('/login', authController.connecter);
router.get('/me', verifierSession, authController.obtenirProfil);
router.get('/logout', verifierSession, authController.deconnecter); // GET /api/auth/logout
router.patch('/:id/changePassword', verifierSession, authController.modifierPassword);
router.post('/forgotPassword', authController.motDePasseOublie);
router.post('/forgotPassword/code', verifierCleComptoir, authController.obtenirCodeReinitialisation);
router.post('/resetPassword', authController.reinitialiserMotDePasse);

/**
 * @openapi
 * /api/auth/forgotPassword/code:
 *   post:
 *     summary: Consulter le code de réinitialisation (comptoir)
 *     description: Requiert la clé comptoir configurée dans JETON_ADMIN.
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *     responses:
 *       200:
 *         description: Code et heure d'expiration.
 *       401:
 *         description: Clé comptoir absente ou invalide.
 *       404:
 *         description: Aucun code valide pour cette adresse.
 * /api/auth/resetPassword:
 *   post:
 *     summary: Réinitialiser le mot de passe avec un code
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, code, newPassword, confirmPassword]
 *             properties:
 *               email:
 *                 type: string
 *                 format: email
 *               code:
 *                 type: string
 *                 pattern: '^[0-9]{6}$'
 *               newPassword:
 *                 type: string
 *                 minLength: 10
 *               confirmPassword:
 *                 type: string
 *     responses:
 *       200:
 *         description: Mot de passe modifié ; le client doit se reconnecter.
 *       400:
 *         description: Données invalides, code erroné, expiré ou déjà utilisé.
 */
/**
 * @openapi
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 */

module.exports = router;