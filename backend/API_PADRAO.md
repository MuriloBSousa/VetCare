# Padrão da API (VetCare Backend)

## Base
- Formato: JSON
- Prefixo: `/api`
- Front-end permitido (CORS): `http://localhost:5173`

## Padrão de resposta (sucesso)
```json
{
  "success": true,
  "message": "OK",
  "data": {},
  "errors": null
}
```

## Padrão de resposta (erro)
```json
{
  "success": false,
  "message": "Mensagem de erro",
  "data": null,
  "errors": {
    "campo": ["Descrição do erro"]
  }
}
```

## Códigos HTTP (uso)
- `200` OK
- `201` Criado
- `400` Requisição inválida
- `401` Não autenticado
- `403` Sem permissão
- `404` Não encontrado
- `422` Erro de validação
- `500` Erro interno

## Rotas iniciais (planejadas)
### Auth
- `POST /api/login`
- `GET /api/me`
- `POST /api/logout`

### Usuários (admin)
- `GET /api/usuarios`
- `GET /api/usuarios/{id}`
- `POST /api/usuarios`
- `PUT /api/usuarios/{id}`
- `PATCH /api/usuarios/{id}/status`

### Domínio (próximas etapas)
- `/api/tutores`
- `/api/animais`
- `/api/agendamentos`
- `/api/atendimentos`
- `/api/prontuarios`
- `/api/pagamentos`
- `/api/relatorios`
