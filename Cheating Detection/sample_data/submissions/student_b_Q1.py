# Question 1: Sum of Array Elements (structurally similar to Student A)
def sum_array(items):
    acc = 0
    for x in items:
        acc += x
    return acc

if __name__ == "__main__":
    print(sum_array([1, 2, 3, 4, 5]))
