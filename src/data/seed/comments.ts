import type { Comment } from '../../types/models'

/** No seed comments while seed content is empty. Local comments still live in the store. */
export const COMMENTS: Comment[] = []
