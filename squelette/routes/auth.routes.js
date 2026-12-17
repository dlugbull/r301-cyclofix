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
 * tags:
 *   - name: Comptes
 *     description: Création de compte, connexion et gestion de la session client.
 *   - name: Mots de passe
 *     description: Changement du mot de passe et procédure de récupération.
 *   - name: Comptoir
 *     description: Outil protégé permettant à Karim de consulter un code temporaire.
 * components:
 *   securitySchemes:
 *     bearerAuth:
 *       type: http
 *       scheme: bearer
 *       bearerFormat: JWT
 *       description: Jeton de session client obtenu à la création du compte ou à la connexion.
 *     comptoirAuth:
 *       type: http
 *       scheme: bearer
 *       description: Clé du comptoir configurée sur le serveur dans JETON_ADMIN.
 *   schemas:
 *     Erreur:
 *       type: object
 *       properties:
 *         erreur:
 *           type: object
 *           properties:
 *             code:
 *               type: string
 *             message:
 *               type: string
 *     ProfilClient:
 *       type: object
 *       required: [id, nom, prenom, email, date_ajout]
 *       properties:
 *         id:
 *           type: integer
 *           example: 42
 *         nom:
 *           type: string
 *           example: Martin
 *         prenom:
 *           type: string
 *           example: Paul
 *         email:
 *           type: string
 *           format: email
 *           example: paul.martin@example.fr
 *         date_ajout:
 *           type: string
 *           format: date-time
 *     SessionClient:
 *       allOf:
 *         - $ref: '#/components/schemas/ProfilClient'
 *         - type: object
 *           required: [token]
 *           properties:
 *             token:
 *               type: string
 *               description: Jeton Bearer valable deux heures.
 *     Message:
 *       type: object
 *       required: [message]
 *       properties:
 *         message:
 *           type: string
 *     CodeReinitialisation:
 *       type: object
 *       required: [code, expires_at]
 *       properties:
 *         code:
 *           type: string
 *           pattern: '^[0-9]{6}$'
 *           example: '004271'
 *         expires_at:
 *           type: string
 *           format: date-time
 *     Inscription:
 *       type: object
 *       required: [prenom, nom, email, password, confirmPassword]
 *       properties:
 *         prenom:
 *           type: string
 *         nom:
 *           type: string
 *         email:
 *           type: string
 *           format: email
 *         password:
 *           type: string
 *           minLength: 10
 *           description: Au moins 10 caractères, dont un chiffre.
 *         confirmPassword:
 *           type: string
 *     Connexion:
 *       type: object
 *       required: [email, password]
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *         password:
 *           type: string
 *     ChangementMotDePasse:
 *       type: object
 *       required: [currentPassword, newPassword, confirmPassword]
 *       properties:
 *         currentPassword:
 *           type: string
 *         newPassword:
 *           type: string
 *           minLength: 10
 *           description: Au moins 10 caractères, dont un chiffre.
 *         confirmPassword:
 *           type: string
 *     DemandeCode:
 *       type: object
 *       required: [email]
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *     ReinitialisationMotDePasse:
 *       type: object
 *       required: [email, code, newPassword, confirmPassword]
 *       properties:
 *         email:
 *           type: string
 *           format: email
 *         code:
 *           type: string
 *           pattern: '^[0-9]{6}$'
 *         newPassword:
 *           type: string
 *           minLength: 10
 *           description: Au moins 10 caractères, dont un chiffre.
 *         confirmPassword:
 *           type: string
 *   responses:
 *     Erreur500:
 *       description: Erreur interne du serveur.
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Erreur'
 * /api/auth/create:
 *   post:
 *     tags: [Comptes]
 *     summary: Créer un compte client
 *     description: L'adresse email est unique sans tenir compte des majuscules. Le client est connecté automatiquement après son inscription.
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/Inscription'
 *     responses:
 *       '201':
 *         description: Compte créé et session ouverte.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SessionClient'
 *       '400':
 *         description: Champ manquant, adresse email invalide, mot de passe non conforme ou confirmation différente.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             examples:
 *               champsManquants:
 *                 value:
 *                   erreur:
 *                     code: CHAMP_MANQUANT
 *                     message: Tous les champs sont requis
 *               emailInvalide:
 *                 value:
 *                   erreur:
 *                     code: EMAIL_INVALIDE
 *                     message: L’adresse email est invalide.
 *               motDePasseInvalide:
 *                 value:
 *                   erreur:
 *                     code: PASSWORD_INVALIDE
 *                     message: Le mot de passe doit contenir au moins 10 caractères et un chiffre.
 *               confirmationDifferente:
 *                 value:
 *                   erreur:
 *                     code: PASSWORD_DIFFERENT
 *                     message: Les mots de passe ne correspondent pas.
 *       '409':
 *         description: Un compte existe déjà avec cette adresse email.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: EMAIL_DEJA_UTILISE
 *                 message: Un compte existe déjà avec cet email.
 *       '500':
 *         $ref: '#/components/responses/Erreur500'
 * /api/auth/login:
 *   post:
 *     tags: [Comptes]
 *     summary: Se connecter avec son adresse email
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/Connexion'
 *     responses:
 *       '200':
 *         description: Connexion réussie.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/SessionClient'
 *       '400':
 *         description: Email ou mot de passe manquant.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: CHAMP_MANQUANT
 *                 message: Tous les champs sont requis
 *       '401':
 *         description: Le même message est renvoyé pour une adresse inconnue ou un mot de passe incorrect.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: IDENTIFIANTS_INCORRECTS
 *                 message: Identifiants incorrects.
 *       '500':
 *         $ref: '#/components/responses/Erreur500'
 * /api/auth/me:
 *   get:
 *     tags: [Comptes]
 *     summary: Obtenir le profil du client connecté
 *     description: Dans Swagger, cliquer sur Authorize et saisir le jeton Bearer obtenu à la création du compte ou à la connexion.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Profil du client connecté.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/ProfilClient'
 *       '401':
 *         description: Jeton invalide, expiré ou session révoquée.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             examples:
 *               jetonInvalide:
 *                 value:
 *                   erreur:
 *                     code: NON_AUTHENTIFIE
 *                     message: Une session valide est requise.
 *               sessionFermee:
 *                 value:
 *                   erreur:
 *                     code: NON_AUTHENTIFIE
 *                     message: La session a expiré ou a été fermée.
 *       '404':
 *         description: Compte introuvable.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: CLIENT_INTROUVABLE
 *                 message: Compte introuvable.
 *       '500':
 *         $ref: '#/components/responses/Erreur500'
 * /api/auth/logout:
 *   get:
 *     tags: [Comptes]
 *     summary: Fermer la session client
 *     description: Révoque la session courante. Le jeton ne peut plus être utilisé ensuite. Dans Swagger, cliquer sur Authorize et saisir le jeton Bearer du client.
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       '200':
 *         description: Session fermée.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *             example:
 *               message: Vous êtes déconnecté.
 *       '401':
 *         description: Jeton invalide, expiré ou session déjà révoquée.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: NON_AUTHENTIFIE
 *                 message: Une session valide est requise.
 *       '500':
 *         $ref: '#/components/responses/Erreur500'
 * /api/auth/{id}/changePassword:
 *   patch:
 *     tags: [Mots de passe]
 *     summary: Changer le mot de passe du client connecté
 *     description: Le mot de passe actuel est vérifié. Les autres sessions sont fermées, mais la session utilisée ici reste active. Dans Swagger, cliquer sur Authorize et saisir le jeton Bearer du client.
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Identifiant du client connecté.
 *         schema:
 *           type: integer
 *           minimum: 1
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/ChangementMotDePasse'
 *     responses:
 *       '200':
 *         description: Mot de passe changé.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *             example:
 *               message: Mot de passe modifié.
 *       '400':
 *         description: Identifiant ou données de mot de passe invalides.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             examples:
 *               champsManquants:
 *                 value:
 *                   erreur:
 *                     code: CHAMP_MANQUANT
 *                     message: Tous les champs sont requis
 *               identifiantInvalide:
 *                 value:
 *                   erreur:
 *                     code: ID_INVALIDE
 *                     message: Identifiant client invalide.
 *               motDePasseInvalide:
 *                 value:
 *                   erreur:
 *                     code: PASSWORD_INVALIDE
 *                     message: Le mot de passe doit contenir au moins 10 caractères et un chiffre.
 *               confirmationDifferente:
 *                 value:
 *                   erreur:
 *                     code: PASSWORD_DIFFERENT
 *                     message: Les mots de passe ne correspondent pas.
 *       '401':
 *         description: Session invalide ou mot de passe actuel incorrect.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             examples:
 *               sessionInvalide:
 *                 value:
 *                   erreur:
 *                     code: NON_AUTHENTIFIE
 *                     message: Une session valide est requise.
 *               motDePasseActuelIncorrect:
 *                 value:
 *                   erreur:
 *                     code: MOT_DE_PASSE_INCORRECT
 *                     message: Le mot de passe actuel est incorrect.
 *       '403':
 *         description: L'identifiant demandé ne correspond pas au client connecté.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: ACCES_INTERDIT
 *                 message: Vous ne pouvez modifier que votre propre mot de passe.
 *       '500':
 *         $ref: '#/components/responses/Erreur500'
 * /api/auth/forgotPassword:
 *   post:
 *     tags: [Mots de passe]
 *     summary: Demander un code de récupération
 *     description: Crée un code à six chiffres, valable 15 minutes. La réponse est identique qu'un compte existe ou non.
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/DemandeCode'
 *     responses:
 *       '200':
 *         description: Réponse générique ne révélant pas si un compte existe.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *             example:
 *               message: Si un compte existe avec cet email, un code a été créé. Appelez-nous au 03 84 00 00 00.
 *       '400':
 *         description: Adresse email manquante.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: CHAMP_MANQUANT
 *                 message: L’adresse email est requise.
 *       '500':
 *         $ref: '#/components/responses/Erreur500'
 * /api/auth/forgotPassword/code:
 *   post:
 *     tags: [Comptoir]
 *     summary: Consulter le code de récupération d'un client
 *     description: Réservé à Karim. Envoyer la clé comptoir comme jeton Bearer et saisir l'adresse email dans le formulaire. Le code est utilisable une seule fois et expire après 15 minutes.
 *     security:
 *       - comptoirAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/DemandeCode'
 *     responses:
 *       '200':
 *         description: Code et date d'expiration.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/CodeReinitialisation'
 *       '400':
 *         description: Adresse email manquante.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: CHAMP_MANQUANT
 *                 message: L’adresse email est requise.
 *       '401':
 *         description: Clé comptoir absente ou incorrecte.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: NON_AUTHENTIFIE
 *                 message: Une clé comptoir valide est requise.
 *       '404':
 *         description: Aucun code de récupération valide pour cette adresse.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             example:
 *               erreur:
 *                 code: CODE_INDISPONIBLE
 *                 message: Aucun code de réinitialisation valide.
 *       '500':
 *         $ref: '#/components/responses/Erreur500'
 * /api/auth/resetPassword:
 *   post:
 *     tags: [Mots de passe]
 *     summary: Réinitialiser le mot de passe avec le code reçu de Karim
 *     description: Le code faux, expiré ou déjà utilisé est refusé avec le même message. Toutes les sessions existantes sont fermées et le client doit se reconnecter.
 *     requestBody:
 *       required: true
 *       content:
 *         application/x-www-form-urlencoded:
 *           schema:
 *             $ref: '#/components/schemas/ReinitialisationMotDePasse'
 *     responses:
 *       '200':
 *         description: Mot de passe changé ; aucune session n'est ouverte.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Message'
 *             example:
 *               message: Mot de passe changé, connectez-vous.
 *       '400':
 *         description: Données invalides, ou code faux, expiré ou déjà utilisé.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Erreur'
 *             examples:
 *               emailOuCodeManquant:
 *                 value:
 *                   erreur:
 *                     code: CHAMP_MANQUANT
 *                     message: Une adresse email et un code sont requis.
 *               autreChampManquant:
 *                 value:
 *                   erreur:
 *                     code: CHAMP_MANQUANT
 *                     message: Tous les champs sont requis
 *               motDePasseInvalide:
 *                 value:
 *                   erreur:
 *                     code: PASSWORD_INVALIDE
 *                     message: Le mot de passe doit contenir au moins 10 caractères et un chiffre.
 *               confirmationDifferente:
 *                 value:
 *                   erreur:
 *                     code: PASSWORD_DIFFERENT
 *                     message: Les mots de passe ne correspondent pas.
 *               codeInvalide:
 *                 value:
 *                   erreur:
 *                     code: CODE_INVALIDE
 *                     message: Code de réinitialisation invalide ou expiré.
 *       '500':
 *         $ref: '#/components/responses/Erreur500'
 */

module.exports = router;