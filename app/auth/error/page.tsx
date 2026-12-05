import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams

  return (
    <div className="flex w-full justify-center p-6 md:p-10">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle className="font-medium text-lg tracking-normal">
            Sorry, something went wrong.
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            {error ? `Code error: ${error}` : 'An unspecified error occurred.'}
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
