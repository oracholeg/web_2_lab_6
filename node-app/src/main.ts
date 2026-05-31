import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.enableCors();

  const configService = app.get(ConfigService);
  const keycloakUrl = configService.get(
    'KC_AUTH_SERVER_URL',
    'http://localhost:8080',
  );
  const realm = configService.get('KC_REALM', 'danil');
  const tokenUrl = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/token`;
  const authUrl = `${keycloakUrl}/realms/${realm}/protocol/openid-connect/auth`;

  const config = new DocumentBuilder()
    .setTitle('Products API')
    .setDescription('API категорій та продуктів')
    .setVersion('1.0')
    .addServer('http://localhost:3000', 'Локальний сервер')
    .addOAuth2(
      {
        type: 'oauth2',
        description: 'OAuth2 Keycloak',
        flows: {
          authorizationCode: {
            authorizationUrl: authUrl,
            tokenUrl,
            scopes: {
              openid: 'OpenID Connect',
              profile: 'Profile',
              email: 'Email',
            },
          },
          clientCredentials: {
            tokenUrl,
            scopes: {
              openid: 'OpenID Connect',
            },
          },
        },
      },
      'OAuth2',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    swaggerOptions: {
      oauth2RedirectUrl: 'http://localhost:3000/api/oauth2-redirect.html',
      initOAuth: {
        clientId: configService.get('KC_CLIENT_ID', 'products-app'),
        clientSecret: configService.get('KC_SECRET'),
        scopes: ['openid', 'profile', 'email'],
        usePkceWithAuthorizationCodeGrant: false,
      },
    },
  });

  await app.listen(3000);
}

bootstrap();
