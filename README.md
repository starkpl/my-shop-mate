# my-shop-mate

This is the first draft of MyShopMate app description.

MyShopMate is my personal project to help me with my grocery shopping. Currently I note all the things I need to buy during the week in my smartphone's notebook and go through the list when I shop (and I tick what is already bought). Sometimes I go through previous shoppings (just scroll down) and check what I was buying previously, so I can recall something I need again. 

## Issues I have today

- My notebook app is online. Sometimes I'm deep inside the shop and don't get the signal, so app will not start. My new app needs to work offline too.
- All shoppings are on a single page. I need to be able to easily create new shopping list, but still be able to go to previous ones.
- Sometimes I look at one of the previous lists and think "hey, I need to buy that again". I need to type the product again on the top of the list, I wish there would be a button (for example on hover) that would copy the product to the current list (unless it's already there).

## Technologies

I'm learning React and would really like to do it in React. I'm still on basic level of React, but I'm advanced in Angular+Typescript, so this project could be a good entrypoint for more advanced React usage. I want to do all the good patterns, but without overengineering.
For now I imagine this app as frontend only, keeping memory in the browser. In further steps I might introduce some export/import possibility (just file download/uplaod, or even integration with Google Drive).

## Requirements / Ideas

- Easy way to create a new shopping list. It doesn't have to have a name, probably just a date as identifier is enough.
- Easy way to move between current and previous shopping lists
- Easy way to add new items to the list.
- Easy way to quickly copy the item from previous list to the current one (unless it's already there)
- Easy way to delete item from the list
- Tick if the item is already in the basket (a bit like a TODO list)
- Idea for future: automatically export the lists to Google Drive and allow to import it (for example in different browser). No advanced two-way sync for now.
- Very simple minimalistic UI, the list and items are the most important part, it needs to be readable
