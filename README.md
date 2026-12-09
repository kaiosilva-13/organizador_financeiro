# Organizaê — Sistema Web para Gerenciamento Financeiro Pessoal

> **Projeto Integrador I** — Curso Superior de Tecnologia em Sistemas para Internet (4º Período)  
> **Instituição:** Instituto Federal de Educação, Ciência e Tecnologia do Rio Grande do Norte (IFRN) — *Campus* Currais Novos  
> **Orientador:** Prof. Me. Francisco Braulio Silva de Oliveira  
> **Acesso ao Sistema (Deploy):** [https://organizae-ifcn.vercel.app/](https://organizae-ifcn.vercel.app/)

---

## 📖 Sobre o Projeto

O **Organizaê** é um sistema web para gerenciamento financeiro pessoal. O projeto consistiu no desenvolvimento de uma aplicação web responsiva voltada para o controle prático de receitas, despesas, contas financeiras, gastos fixos recorrentes, metas de economia e compras parceladas, centralizando o acompanhamento do orçamento em um único ambiente digital seguro e intuitivo.

---

## ✨ Funcionalidades Principais

* **Autenticação e Segurança:** Cadastro e login com criptografia de senhas (`bcrypt`), controle de sessão via `JWT` e login social com **Google OAuth 2.0**.
* **Contas e Categorias:** Organização personalizada de saldos por contas (carteira, banco, poupança) e categorização de movimentações.
* **Movimentações Financeiras:** Registro de receitas e despesas com recálculo automático do saldo das contas vinculadas.
* **Gastos Fixos Recorrentes:** Controle de despesas mensais com ativação/desativação sem perda do histórico anterior e alertas de vencimento por e-mail.
* **Metas Financeiras:** Criação e acompanhamento visual do progresso de objetivos de economia.
* **Compras Parceladas:** Gestão de compras de maior valor com controle automático do abatimento de parcelas.
* **Dashboard Interativo:** Painel consolidado com resumo de saldos, gráficos comparativos por categoria e *insights* de educação financeira.

---

## 🛠️ Tecnologias Utilizadas

* **Front-end:** React (v19.2), TypeScript, Vite e Tailwind CSS.
* **Back-end:** Node.js, NestJS (v10), TypeORM (v0.3), JWT e Google OAuth 2.0.
* **Banco de Dados:** PostgreSQL (v16).
* **Infraestrutura e Versionamento:** Docker, Docker Compose, Git e GitHub.

---

## 👥 Componentes

| Integrante | Papel Principal |
| :--- | :--- |
| **Kaio Vitor** | Líder Técnico / Front-end |
| **Melyssa Tainá** | Modelagem e Estrutura de Banco de Dados (PostgreSQL) |
| **Luiz Felipe** | Validação de Dados e Testes |
| **Antony Thiago** | Back-end, Autenticação e Rotas da API |
| **Natanael Franklin** | Back-end e Integração Front-end/API |
