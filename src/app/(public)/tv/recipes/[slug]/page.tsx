import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Card, SourceList, TvPageShell } from '@/components/tv/tv-page-shell'
import { RECIPES, RECIPE_SOURCES } from '@/lib/tv/patient-content'

export function generateStaticParams() {
  return RECIPES.map((recipe) => ({ slug: recipe.slug }))
}

export const dynamicParams = false

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const recipe = RECIPES.find((item) => item.slug === slug)
  if (!recipe) return {}
  return {
    title: `${recipe.name} | Recipe of the week | NeuroChiro`,
    description: recipe.blurb,
    alternates: { canonical: `https://neurochiro.co/tv/recipes/${recipe.slug}` },
    openGraph: { images: [{ url: `https://neurochiro.co${recipe.photo}`, width: 960, height: 720 }] },
  }
}

export default async function RecipePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const recipe = RECIPES.find((item) => item.slug === slug)
  if (!recipe) notFound()
  return (
    <TvPageShell eyebrow="Recipe of the week" title={recipe.name} lead={recipe.blurb}>
      <Image src={recipe.photo} alt={recipe.name} width={960} height={720} priority className="w-full rounded-2xl" />
      <p className="text-sm text-neuro-gray">Photo is an illustration of the finished dish.</p>
      <ul className="flex flex-wrap gap-2">
        {recipe.meta.map((item) => (
          <li key={item.label} className="rounded-full bg-neuro-navy px-4 py-1.5 text-sm font-extrabold text-white">
            {item.label} {item.value}
          </li>
        ))}
      </ul>
      <Card title="What makes it lighter">
        <ul className="list-disc space-y-1 pl-5 text-neuro-gray">
          {recipe.lighter.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </Card>
      {recipe.notes.length > 0 ? (
        <Card title="Safety and allergy notes">
          <ul className="list-disc space-y-1 pl-5 text-neuro-gray">
            {recipe.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </Card>
      ) : null}
      <Card title="Ingredients">
        <ul className="space-y-1">
          {recipe.ingredients.map((item) => (
            <li key={`${item.amount}${item.item}`}>
              <span className="font-bold">{item.amount}</span> {item.item}
            </li>
          ))}
        </ul>
      </Card>
      <Card title="Steps">
        <ol className="list-decimal space-y-2 pl-5">
          {recipe.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        {recipe.tip ? <p className="mt-3 rounded-xl bg-neuro-cream p-3 text-neuro-navy"><span className="font-black">Tips:</span> {recipe.tip}</p> : null}
      </Card>
      {recipe.serve ? (
        <Card title="Serve it with">
          <p className="text-neuro-gray">{recipe.serve}</p>
          {recipe.storage ? <p className="mt-2 text-neuro-gray">{recipe.storage}</p> : null}
        </Card>
      ) : null}
      <SourceList items={RECIPE_SOURCES} />
      <Link href="/tv/recipes" className="inline-block font-bold text-neuro-orange-ink underline">
        More recipes
      </Link>
    </TvPageShell>
  )
}
