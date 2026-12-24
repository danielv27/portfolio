<template>
  <section id="work">
    <UniversityProjects />
    <HomelabSection />

    <div class="stage-content">
      <div id="open-source" class="step step-opener">
        <div class="step-inner">
          <div class="step-text">
            <h2>Open source for the PS Vita</h2>
            <p class="mt-5 text-lg md:text-xl md:leading-relaxed">
              Two old games I'm bringing to the PS Vita. The code for both is public.
            </p>
          </div>
        </div>
      </div>
      <RaymanProject />
      <article class="step step-hold step-openlf2">
        <div class="step-inner">
          <div class="step-text">
            <h3 class="text-2xl md:text-4xl">OpenLF2 Vita Edition</h3>
            <p class="mt-5 md:text-lg">
              Little Fighter 2 for the PS Vita, released in December 2026. It builds on the open-source OpenLF2 engine and adds a home screen for the handheld, buttons you can remap, and fights that fill the screen.
            </p>
            <a class="link mt-6 inline-block" href="https://github.com/danielv27/OpenLF2-Vita" target="_blank" rel="noopener">See OpenLF2 Vita Edition</a>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup lang="ts">
import HomelabSection from '@components/HomelabSection.vue'
import RaymanProject from '@components/RaymanProject.vue'
import UniversityProjects from '@components/UniversityProjects.vue'
</script>
