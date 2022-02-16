# User Endpoints

## `/user`

### `GET /`

return **"You are in the Users Endpoint."**.

### `POST /`

if unique `email` and `username`  
|- create a new user and send confirmation email.  
|  
|- else, return **"account with this email/username already exists"**.

### `PUT /`

if logged in  
|- update user information with any body of request which is different than the user information in the databse.  
|  
|- else, return **"access denied"**.

### `GET /id#`

if logged in  
|- return information for user with `id#`.  
| -- `first name`  
| -- `last name`  
| -- `DOB`  
| -- `location`  
| -- `gender`  
| -- `sexuality`  
|  
|- else, return **"access denied"**.

### `DELETE /id#`

if logged in AND if logged in user `id# === user`.  
|- delete a user with `id#`.  
|  
|- else, return **"access denied"**.

### `GET /all`

if logged in AND if `user` has admin level access.  
|- return all users.  
| -- `first name`  
| -- `last name`  
| -- `DOB`  
| -- `location`  
| -- `gender`  
| -- `sexuality`  
|  
|- else, return **"access denied"**.

### `DELETE /all` **[DANGEROUS]**

if logged in AND if `user` has admin access.  
|- delete all users.  
|  
|- else, return **"access denied"**.
