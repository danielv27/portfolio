<template>
  <SceneBackdrop />
  <NavBar />
  <main class="pointer-events-none relative">
    <StageSection />
    <ExperienceSection />
    <EducationSection />
    <WorkSection />
    <HobbiesSection />
    <ContactSection />
  </main>
</template>

<script setup lang="ts">
import NavBar from '@components/NavBar.vue'
import SceneBackdrop from '@components/SceneBackdrop.vue'
import StageSection from '@components/StageSection.vue'
import WorkSection from '@components/WorkSection.vue'
import ExperienceSection from '@components/ExperienceSection.vue'
import EducationSection from '@components/EducationSection.vue'
import HobbiesSection from '@components/HobbiesSection.vue'
import ContactSection from '@components/ContactSection.vue'
</script>
