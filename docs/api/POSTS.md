e Posts Endpoints

## `/posts`

### `POST /`

if all are filled sufficiently
|- create a new post.  
|  
|- else, return **"error"**.

**request:** post information body and media  
**response:** 200 OK

### `PUT /:id`

if logged in  
|- update post information with any body of request which is different than the user information in the databse except media.  
|  
|- else, return **"access denied"**.

**request:** post id  
**response:** 200 OK

### `POST /like/:id`

if logged in  
|- add post to list of liked posts.  
|  
|- else, return **"access denied"**.

**request:** post id  
**response:** 200 OK

### `POST /save/:id`

if logged in  
|- add post to list of save posts.  
|  
|- else, return **"access denied"**.

**request:** post id  
**response:** 200 OK

### `GET /:id`

if logged in  
|- return all information.  
|  
|- else, return content of post.

**request:** post id  
**responnse:** 200 OK and post information

### `DELETE /:id`

if logged in AND authoiized.  
|- delete a post with `id`.  
|  
|- else, return **"access denied"**.

**request:** post id  
**response:** 200 OK
