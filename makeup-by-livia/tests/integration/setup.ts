const url = process.env.TEST_DATABASE_URL;
if (!url) throw new Error("Defina TEST_DATABASE_URL (banco exclusivo para testes) para rodar os testes de integração.");
if (!/test/i.test(new URL(url).pathname)) throw new Error("TEST_DATABASE_URL deve apontar para um banco cujo nome contenha 'test'.");
process.env.DATABASE_URL = url;
