import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { TvPageShell } from '@/components/tv/tv-page-shell'
import { RECIPES } from '@/lib/tv/patient-content'

export const metadata: Metadata = {
  title: 'Recipe of the week | NeuroChiro',
  description: 'Southern favorites with big flavor, made a little lighter.',
  alternates: { canonical: 'https://neurochiro.co/tv/recipes' },
}

export default function RecipesPage() {
  return (
    <TvPageShell eyebrow="Recipe of the week" title="Southern flavor, made a little lighter" lead="Five favorites with all the flavor and less oil. Tap one for the full recipe.">
      <ul className="space-y-4">
        {RECIPES.map((recipe) => (
          <li key={recipe.slug}>
            <Link href={`/tv/recipes/${recipe.slug}`} className="flex gap-4 rounded-2xl border-2 border-neuro-navy/10 bg-white p-3">
              <Image src={recipe.photo} alt={recipe.name} width={120} height={90} className="h-[90px] w-[120px] flex-none rounded-xl object-cover" />
              <span>
                <span className="block text-lg font-black">{recipe.name}</span>
                <span className="block text-sm text-neuro-gray">{recipe.meta.map((item) => `${item.label} ${item.value}`).join(' \u00b7 ')}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </TvPageShell>
  )
}
