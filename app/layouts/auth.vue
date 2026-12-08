<template>
  <main class="login">
    <section class="login-brand" aria-label="Helora Invite">
      <UiLogo dark />
      <div>
        <h1 class="login-headline">Setiap cerita punya cara <em>indah</em> untuk dirayakan.</h1>
        <p class="login-desc">
          Buat undangan digital yang personal, bagikan kebahagiaan, dan abadikan momen spesial bersama orang-orang terdekat.
        </p>
      </div>
      <div class="login-deco" aria-hidden="true">&amp;</div>
    </section>
    <section class="login-panel">
      <div class="login-form-wrap enter">
        <slot />
      </div>
    </section>
  </main>
</template>
