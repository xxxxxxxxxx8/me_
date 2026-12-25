# Creates DVWA's database, or puts it back to the way it was on the first day.
from dvwa import Session

me = Session("low", sign_in=False)
me.get("/setup.php")
me.post("/setup.php", create_db=1, user_token=me.token)
print("DVWA is ready" if "Setup successful" in me.get("/setup.php")[1] else "Something went wrong, open /setup.php")
