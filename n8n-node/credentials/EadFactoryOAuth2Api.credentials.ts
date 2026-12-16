// EAD Factory credential for n8n — @g-digital/n8n-nodes-ead-factory 1.6.0. Generated file: do not edit by hand.
// Architecture: REST-direct (Epic 12 ADR 0008). Token: fetched by the node for
// session/token auth; for the OAuth2 service-account style, n8n's oAuth2Api acquires it.

import {
  ICredentialType,
  INodeProperties,
} from 'n8n-workflow';

export class EadFactoryOAuth2Api implements ICredentialType {
  name = 'eadFactoryOAuth2Api';
  // Epic 16: adopt n8n's built-in OAuth2 client_credentials. Extending oAuth2Api
  // hands token acquisition, caching and refresh to n8n itself.
  extends = ['oAuth2Api'];
  displayName = 'EAD Factory OAuth2 API';

  icon = { light: 'file:icon.svg', dark: 'file:icon.dark.svg' } as const;
  documentationUrl = 'https://github.com/g-digital-by-Garrigues/n8n-nodes-ead-factory#credentials';

  properties: INodeProperties[] = [
    {
      displayName: 'API Base URL',
      name: 'baseUrl',
      type: 'string',
      default: 'https://api.gcloudfactory.com',
      description: "Gateway ROOT URL (e.g. https://api.int.gcloudfactory.com) — each manager's path prefix is appended automatically; do NOT include a manager path here",
    },
    // n8n's oAuth2Api base supplies Client ID, Client Secret, Access Token URL and
    // Scope as editable fields. We only pin the grant type and how the client secret
    // is sent; n8n acquires, caches and refreshes the token itself.
    {
      displayName: 'Grant Type',
      name: 'grantType',
      type: 'hidden',
      default: 'clientCredentials',
    },
    {
      displayName: 'Authentication',
      name: 'authentication',
      type: 'hidden',
      default: 'body',
    },
  ];

  // No declarative test: extending oAuth2Api makes n8n validate the credential by
  // acquiring a client_credentials token on Save. A hand-rolled test would duplicate
  // (and drift from) that machinery.
}
