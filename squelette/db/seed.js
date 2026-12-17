const bcrypt = require('bcrypt');
const pool = require('./pool');

const comptesDemo = [
    {
        email: 'paul.martin@example.fr',
        password: 'CycloFixDemo2026!',
        nom: 'Martin',
        prenom: 'Paul'
    },
    {
        email: 'lea.bernard@example.fr',
        password: 'VeloDemo2026!',
        nom: 'Bernard',
        prenom: 'Léa'
    }
];

async function creerComptesDemo() {
    try {
        for (const compte of comptesDemo) {
            const hash = await bcrypt.hash(compte.password, 10);
            await pool.query(
                `INSERT INTO Clients (email, password, nom, prenom)
                 VALUES ($1, $2, $3, $4)
                 ON CONFLICT DO NOTHING`,
                [compte.email, hash, compte.nom, compte.prenom]
            );
        }
        console.log('Comptes de démonstration créés ou déjà présents.');
    } finally {
        await pool.end();
    }
}

if (require.main === module) {
    creerComptesDemo().catch(err => {
        console.error('Impossible de créer les comptes de démonstration.', err);
        process.exitCode = 1;
    });
}

module.exports = {creerComptesDemo};
