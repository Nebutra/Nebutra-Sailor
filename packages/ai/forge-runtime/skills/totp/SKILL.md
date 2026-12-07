---
name: totp
description: "RFC 6238 live 2FA/TOTP codes, code verification, otpauth:// URI parser & setup QR — runs locally in browser or via API"
version: 1.0.0
allowed_tools: []
mcp_servers: []
---

## What this skill does

RFC 6238 live 2FA/TOTP codes, code verification, otpauth:// URI parser & setup QR — runs locally in browser or via API

中文：RFC 6238 动态口令（2FA/TOTP）实时算码、验证码校验、otpauth:// 解析与配置二维码生成，支持全程浏览器本地计算

## When to use

- Human or agent needs **2FA / TOTP Authenticator** (`hash/totp`).
- Tier: `core` · side-effect: `pure` · meter: `forge.hash.totp`.

## How to invoke

```http
POST /api/v1/tools/invoke/hash/totp
Content-Type: application/json

{"input":{"text":"hello"}}
```

MCP name: `hash__totp`

## Engine

- **rfc6238-totp** 1.0.0
- Upstream: RFC 6238 / RFC 4226 (Web Crypto & node:crypto)

## Composition (next)

Chain these after a successful run when the job continues:

- `image/qr-generate` (MCP: `image__qr-generate`)
- `codec/base32` (MCP: `codec__base32`)
- `security/secret-generate` (MCP: `security__secret-generate`)

## Limits

- Prefer pure/deterministic path; do not invent model calls.
- Respect input schema validation errors from invoke.
