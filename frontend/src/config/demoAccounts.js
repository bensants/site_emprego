// Contas de demonstração: usadas só em desenvolvimento.
// Precisam existir no seed (backend/src/seed.js), com a mesma senha.
export const DEMO_PASSWORD = '123456';

export const DEMO_ACCOUNTS = [
  { label: 'Prestador / João', email: 'joao.eletricista@email.com' },
  { label: 'Contratante / Carlos', email: 'carlos.cliente@email.com' },
];

export const DEMO_ACCOUNTS_MAP = DEMO_ACCOUNTS.reduce((acc, account) => {
  acc[account.email] = account.label;
  return acc;
}, {});