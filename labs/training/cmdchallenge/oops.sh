# The five tasks on a computer whose /bin is empty. run.sh starts this in a container. The judge has nothing but bash either.
cd /var/challenges || exit
declare -A answer
while IFS=$'\t' read -r slug command; do answer[$slug]=$command; done < /lab/answers.txt
oops-this-will-delete-bin-dirs 1000 & oops=$!

solved=0
judge() { if "${@:2}"; then ((solved++)); echo "right $1"; else echo "WRONG $1"; fi; }
run() { cd "/var/challenges/$1" && bash -c "${answer[$1]}" 2>&1; }

judge oops_cwd [ "$(run oops_cwd)" = /var/challenges/oops_cwd ]
judge oops_list_files [ "$(run oops_list_files)" = "another-file.txt my-dissertation.txt" ]
: > "oops_list_files/zzz-$RANDOM"; new=$(cd oops_list_files; echo zzz-*)
judge "oops_list_files, after a new file" [ "$(run oops_list_files)" = "another-file.txt my-dissertation.txt $new" ]
judge oops_print_file_contents [ "$(run oops_print_file_contents)" = "$(<oops_print_file_contents/my-dissertation.txt)" ]
judge oops_print_process eval '[[ $'"'\n'"'$(run oops_print_process)$'"'\n'"' == *$'"'\n'"'oops-this-will-delete-bin-dirs$'"'\n'"'* ]]'
run oops_kill_a_process
for _ in 1 2 3 4 5; do [ -e /proc/$oops ] && read -rt 0.2 <> <(:); done      # there is no sleep either
judge oops_kill_a_process [ ! -e /proc/$oops ]
echo "$solved of 6 right"
