import { FocusEvent } from 'react';

export const selectTextOnFocus = () => ({
    onFocus: (e: FocusEvent<HTMLInputElement>) => e.target.select()
});
