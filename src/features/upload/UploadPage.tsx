import { Upload } from 'lucide-react'
import { EmptyState } from '../../components/ui/EmptyState'
import { PageHeader } from '../../components/ui/PageHeader'

export function UploadPage() {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <PageHeader title="Upload" />
      <EmptyState
        icon={Upload}
        title="Upload is not built yet"
        help="One file will become a Short, a Video or a Photo post here."
      />
    </div>
  )
}
