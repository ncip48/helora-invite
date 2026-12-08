<template>
  <div>
    <LayoutAppTopbar />
    <div class="workspace">
      <LayoutAppSidebar />
      <main id="main" class="ws-main" tabindex="-1">
        <slot />
      </main>
    </div>
  </div>
</template>
