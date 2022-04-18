# Posts Endpoints

## `/posts`

### `GET /`

return **"No Page Found."**.

### `POST /`

if all are filled sufficiently
|- create a new post.  
|  
|- else, return **"error"**.

### `DELETE /id`

if logged in AND authoiized.  
|- delete a post with `id`.  
|  
|- else, return **"access denied"**.

### `PUT /id`

if logged in  
|- update post information with any body of request which is different than the user information in the databse except media.  
|  
|- else, return **"access denied"**.

### `GET /id`

if logged in  
|- return all information.  
|  
|- else, return **"access denied"**.
